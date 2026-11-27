"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encrypt } from "@/lib/crypto";
import { buildOctokit } from "@/lib/github/client";
import { fetchGithubUser, fetchRepos } from "@/lib/github/fetch";
import { reposToSourcePayload } from "@/lib/github/transform";
import type { Json } from "@/lib/supabase/database.types";

function getGithubEnvOrThrow() {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  if (!clientId || !clientSecret)
    throw new Error("Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET.");
  return { clientId, clientSecret, appUrl };
}

export async function startGithubOAuth(): Promise<void> {
  const { clientId, appUrl } = getGithubEnvOrThrow();
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${appUrl}/auth/github`,
    scope: "read:user public_repo",
    allow_signup: "true",
  });
  redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
}

export async function handleGithubCallback(code: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const { clientId, clientSecret } = getGithubEnvOrThrow();

  // Exchange code for token
  const tokenRes = await fetch(
    "https://github.com/login/oauth/access_token",
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
      cache: "no-store",
    }
  );
  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    scope?: string;
    error?: string;
  };

  if (!tokenData.access_token) {
    return { success: false, error: tokenData.error ?? "GitHub OAuth failed." };
  }

  const encryptedToken = await encrypt(tokenData.access_token);
  const admin = createAdminClient();

  await admin.from("github_tokens").upsert(
    {
      user_id: user.id,
      encrypted_token: Buffer.from(encryptedToken).toString("base64"),
      scopes: tokenData.scope ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  // Immediately trigger a sync
  await syncGithubData(user.id);
  return { success: true };
}

export async function syncGithubData(userId: string): Promise<{ success: boolean; error?: string }> {
  const admin = createAdminClient();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.id !== userId) return { success: false, error: "Not authenticated." };

  // Check cache
  const { data: tokenRow } = await admin
    .from("github_tokens")
    .select("encrypted_token, cache_expires_at, github_login")
    .eq("user_id", userId)
    .maybeSingle();

  if (!tokenRow) return { success: false, error: "GitHub not connected." };

  const cacheExpired =
    !tokenRow.cache_expires_at ||
    new Date(tokenRow.cache_expires_at) < new Date();

  if (!cacheExpired) {
    return { success: true }; // Fresh cache, skip API call
  }

  const encryptedBytes = Buffer.from(tokenRow.encrypted_token as string, "base64");
  const octokit = await buildOctokit(new Uint8Array(encryptedBytes));
  const [githubUser, repos] = await Promise.all([
    fetchGithubUser(octokit),
    fetchRepos(octokit),
  ]);

  const payload = reposToSourcePayload(githubUser, repos);

  // Check if source already exists
  const { data: existing } = await supabase
    .from("sources")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "github")
    .maybeSingle();

  if (existing) {
    await supabase
      .from("sources")
      .update({
        payload: payload as unknown as Json,
        label: `GitHub · ${githubUser.login}`,
        verified_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
  } else {
    await supabase.from("sources").insert({
      user_id: userId,
      kind: "github",
      label: `GitHub · ${githubUser.login}`,
      payload: payload as unknown as Json,
      verified_at: new Date().toISOString(),
    });
  }

  // Update cache expiry and GitHub login
  await admin.from("github_tokens").update({
    github_login: githubUser.login,
    github_node_id: githubUser.node_id,
    fetched_at: new Date().toISOString(),
    cache_expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("user_id", userId);

  return { success: true };
}

export async function confirmProjectDraft(
  sourceId: string,
  repoId: number
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const { data: source } = await supabase
    .from("sources")
    .select("payload")
    .eq("id", sourceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!source?.payload) return { success: false, error: "Source not found." };

  const payload = source.payload as { project_drafts?: Array<{ source_repo_id: number; confirmed: boolean }> };
  const drafts = payload.project_drafts ?? [];
  const updated = drafts.map((d) =>
    d.source_repo_id === repoId ? { ...d, confirmed: true } : d
  );

  await supabase
    .from("sources")
    .update({ payload: { ...payload, project_drafts: updated } as unknown as Json })
    .eq("id", sourceId);

  return { success: true };
}

export async function dismissProjectDraft(
  sourceId: string,
  repoId: number
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const { data: source } = await supabase
    .from("sources")
    .select("payload")
    .eq("id", sourceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!source?.payload) return { success: false, error: "Source not found." };

  const payload = source.payload as { project_drafts?: Array<{ source_repo_id: number }> };
  const updated = (payload.project_drafts ?? []).filter(
    (d) => d.source_repo_id !== repoId
  );

  await supabase
    .from("sources")
    .update({ payload: { ...payload, project_drafts: updated } as unknown as Json })
    .eq("id", sourceId);

  return { success: true };
}
