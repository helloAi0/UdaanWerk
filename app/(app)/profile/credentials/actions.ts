"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { credentialUpsertSchema } from "@/lib/validations/credential";

const RESUME_PICKS_MAX = 5;

export async function upsertCredential(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const raw = {
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    issuer: formData.get("issuer") || null,
    issued_on: formData.get("issued_on") || null,
    expires_on: formData.get("expires_on") || null,
    credential_url: formData.get("credential_url") || null,
    verification_status: formData.get("verification_status") ?? "unverified",
  };

  const parsed = credentialUpsertSchema.safeParse(raw);
  if (!parsed.success)
    return { success: false, error: parsed.error.issues[0]?.message };

  const { id, ...fields } = parsed.data;

  if (id) {
    const { error } = await supabase
      .from("credentials")
      .update({ ...fields, verification_status: fields.verification_status ?? "unverified" })
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { success: false, error: error.message };
  } else {
    const { error } = await supabase.from("credentials").insert({
      user_id: user.id,
      name: fields.name,
      issuer: fields.issuer ?? null,
      issued_on: fields.issued_on ?? null,
      expires_on: fields.expires_on ?? null,
      credential_url: fields.credential_url || null,
      verification_status: fields.verification_status ?? "unverified",
    });
    if (error) return { success: false, error: error.message };
  }

  revalidatePath("/profile/credentials");
  return { success: true };
}

export async function deleteCredential(
  credentialId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  // RLS + explicit user_id guard; cascades remove resume_picks row
  const { error } = await supabase
    .from("credentials")
    .delete()
    .eq("id", credentialId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/profile/credentials");
  return { success: true };
}

export async function verifyCredential(
  credentialId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const { data: cred } = await supabase
    .from("credentials")
    .select("credential_url")
    .eq("id", credentialId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!cred?.credential_url) {
    return { success: false, error: "No credential URL to verify." };
  }

  let verified = false;
  try {
    const res = await fetch(cred.credential_url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
    });
    verified = res.ok;
  } catch {
    // Network error treated as "unable to verify"
  }

  const newStatus = verified ? "verified" : "self_attested";
  await supabase
    .from("credentials")
    .update({
      verification_status: newStatus,
    })
    .eq("id", credentialId)
    .eq("user_id", user.id);

  revalidatePath("/profile/credentials");
  return { success: true };
}

export async function toggleResumePick(
  credentialId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const { data: existing } = await supabase
    .from("resume_picks")
    .select("id")
    .eq("user_id", user.id)
    .eq("credential_id", credentialId)
    .maybeSingle();

  if (existing) {
    await supabase.from("resume_picks").delete().eq("id", existing.id);
  } else {
    // Enforce max 5
    const { count } = await supabase
      .from("resume_picks")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    if ((count ?? 0) >= RESUME_PICKS_MAX) {
      return {
        success: false,
        error: `You can only pick ${RESUME_PICKS_MAX} credentials for your resume.`,
      };
    }

    const { error } = await supabase.from("resume_picks").insert({
      user_id: user.id,
      credential_id: credentialId,
    });
    if (error) return { success: false, error: error.message };
  }

  revalidatePath("/profile/credentials");
  return { success: true };
}
