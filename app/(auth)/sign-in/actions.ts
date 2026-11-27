"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SIGN_IN_CONTENT } from "@/lib/app-content";
import { createClient } from "@/lib/supabase/server";
import { magicLinkSchema } from "@/lib/validations/auth";

export interface MagicLinkActionState {
  status: "idle" | "sent" | "error";
  message?: string;
}

async function getOrigin(): Promise<string> {
  const headerStore = await headers();
  const origin = headerStore.get("origin");
  if (origin) return origin;
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "http";
  return host ? `${proto}://${host}` : "http://localhost:3000";
}

export async function sendMagicLinkAction(
  _prevState: MagicLinkActionState,
  formData: FormData
): Promise<MagicLinkActionState> {
  const rawEmail = formData.get("email");
  const parsed = magicLinkSchema.safeParse({
    email: typeof rawEmail === "string" ? rawEmail : "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message:
        parsed.error.issues[0]?.message ?? SIGN_IN_CONTENT.errorFallback,
    };
  }

  const supabase = await createClient();
  const origin = await getOrigin();

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    return {
      status: "error",
      message: error.message || SIGN_IN_CONTENT.errorFallback,
    };
  }

  return {
    status: "sent",
    message: SIGN_IN_CONTENT.magicLinkSentBody,
  };
}

export async function signInWithGithubAction(): Promise<void> {
  const supabase = await createClient();
  const origin = await getOrigin();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: {
      redirectTo: `${origin}/auth/callback`,
    },
  });

  if (error || !data.url) {
    redirect("/sign-in?error=oauth_failed");
  }

  redirect(data.url);
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}
