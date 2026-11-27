import { NextResponse, type NextRequest } from "next/server";
import { handleGithubCallback } from "@/app/(app)/profile/github/actions";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const origin = request.nextUrl.origin;

  if (!code) {
    return NextResponse.redirect(new URL("/profile/github?error=missing_code", origin));
  }

  const result = await handleGithubCallback(code);

  if (!result.success) {
    const url = new URL("/profile/github", origin);
    url.searchParams.set("error", result.error ?? "oauth_failed");
    return NextResponse.redirect(url);
  }

  return NextResponse.redirect(new URL("/profile/github?synced=1", origin));
}
