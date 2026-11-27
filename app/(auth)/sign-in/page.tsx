"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Github, Mail } from "lucide-react";
import { SIGN_IN_CONTENT } from "@/lib/app-content";
import { Button } from "@/components/ui/Button";
import {
  sendMagicLinkAction,
  signInWithGithubAction,
  type MagicLinkActionState,
} from "./actions";

const INITIAL_STATE: MagicLinkActionState = { status: "idle" };

export default function SignInPage() {
  const [state, formAction, isPending] = useActionState(
    sendMagicLinkAction,
    INITIAL_STATE
  );

  return (
    <div className="flex min-h-screen flex-col bg-surface-alt px-6 py-8 md:px-10">
      <div className="mx-auto w-full max-w-[1200px]">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>{SIGN_IN_CONTENT.backHomeLabel}</span>
        </Link>
      </div>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center py-12"
      >
        <div className="rounded-[16px] border border-border bg-surface p-7 shadow-[var(--shadow-card)] md:p-9">
          <div className="mb-6 flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[20px] font-bold tracking-[-0.02em] text-ink">
            <span>{SIGN_IN_CONTENT.brandName}</span>
            <span
              aria-hidden="true"
              className="mt-1 inline-block h-2 w-2 rounded-full bg-accent"
            />
          </div>

          <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink">
            {SIGN_IN_CONTENT.heading}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted">
            {SIGN_IN_CONTENT.subheading}
          </p>

          {state.status === "sent" ? (
            <div
              role="status"
              className="mt-6 rounded-[12px] border border-emerald-200 bg-emerald-50 p-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  aria-hidden="true"
                  className="mt-0.5 h-5 w-5 shrink-0 text-success"
                />
                <div>
                  <p className="text-sm font-semibold text-emerald-900">
                    {SIGN_IN_CONTENT.magicLinkSentTitle}
                  </p>
                  <p className="mt-1 text-sm text-emerald-800">
                    {state.message}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <form action={formAction} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="sign-in-email"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  {SIGN_IN_CONTENT.emailLabel}
                </label>
                <input
                  id="sign-in-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder={SIGN_IN_CONTENT.emailPlaceholder}
                  aria-invalid={state.status === "error"}
                  aria-describedby={
                    state.status === "error" ? "sign-in-error" : undefined
                  }
                  className="h-11 w-full rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand"
                />
              </div>

              {state.status === "error" && state.message && (
                <p
                  id="sign-in-error"
                  role="alert"
                  className="text-sm font-medium text-accent-600"
                >
                  {state.message}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isPending}
                className="w-full"
              >
                <Mail aria-hidden="true" className="h-4 w-4" />
                <span>
                  {isPending
                    ? SIGN_IN_CONTENT.magicLinkPending
                    : SIGN_IN_CONTENT.magicLinkButton}
                </span>
              </Button>
            </form>
          )}

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium text-muted uppercase">
              {SIGN_IN_CONTENT.dividerLabel}
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form action={signInWithGithubAction}>
            <Button type="submit" variant="outline" size="lg" className="w-full">
              <Github aria-hidden="true" className="h-4 w-4" />
              <span>{SIGN_IN_CONTENT.githubButton}</span>
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted">
            {SIGN_IN_CONTENT.legalNote}
          </p>
        </div>
      </main>
    </div>
  );
}
