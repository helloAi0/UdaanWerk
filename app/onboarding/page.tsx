import { redirect } from "next/navigation";
import { CheckCircle2, LogOut } from "lucide-react";

export const dynamic = "force-dynamic";
import { signOutAction } from "@/app/(auth)/sign-in/actions";
import { ONBOARDING_CONTENT, SIGN_IN_CONTENT } from "@/lib/app-content";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.onboarded_at) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-alt px-6 py-8 md:px-10">
      <header className="mx-auto flex w-full max-w-[760px] items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[20px] font-bold tracking-[-0.02em] text-ink">
          <span>{SIGN_IN_CONTENT.brandName}</span>
          <span
            aria-hidden="true"
            className="mt-1 inline-block h-2 w-2 rounded-full bg-accent"
          />
        </span>

        <form action={signOutAction}>
          <Button type="submit" variant="ghost" size="sm">
            <LogOut aria-hidden="true" className="h-4 w-4" />
            <span>{ONBOARDING_CONTENT.signOutLabel}</span>
          </Button>
        </form>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center py-12"
      >
        <section
          aria-labelledby="onboarding-heading"
          className="rounded-[16px] border border-border bg-surface p-7 shadow-[var(--shadow-card)] md:p-10"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-alt px-3.5 py-1 text-xs font-semibold text-brand">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-accent"
            />
            {ONBOARDING_CONTENT.stepBadge}
          </p>

          <h1
            id="onboarding-heading"
            className="mt-5 text-[32px] leading-[1.12] font-bold tracking-[-0.02em] text-ink md:text-[44px]"
          >
            {ONBOARDING_CONTENT.heading}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-muted md:text-lg">
            {ONBOARDING_CONTENT.subheading}
          </p>

          <div className="mt-8 rounded-[12px] border border-border bg-surface-alt p-5">
            <h2 className="text-sm font-semibold text-ink">
              {ONBOARDING_CONTENT.statusTitle}
            </h2>
            <ul className="mt-3 space-y-2.5">
              {ONBOARDING_CONTENT.statusItems.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-sm text-muted"
                >
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-6 text-sm text-muted">
            {ONBOARDING_CONTENT.nextMilestoneNote}
          </p>
        </section>
      </main>
    </div>
  );
}
