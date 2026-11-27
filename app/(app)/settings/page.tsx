import { Lock, Settings } from "lucide-react";
import { EMPTY_STATES, SETTINGS_PRIVACY_CARD } from "@/lib/app-content";
import { EmptyState } from "@/components/app/EmptyState";

export default function SettingsPage() {
  const copy = EMPTY_STATES.settings;

  return (
    <section aria-labelledby="settings-heading" className="space-y-6">
      <h1
        id="settings-heading"
        className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
      >
        {copy.pageTitle}
      </h1>

      <EmptyState
        icon={<Settings className="h-6 w-6" />}
        headline={copy.headline}
        description={copy.description}
        ctaLabel={copy.ctaLabel}
        ctaHref={copy.ctaHref}
      />

      <article
        aria-labelledby="data-privacy-heading"
        className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] md:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-brand/8 text-brand"
            >
              <Lock className="h-5 w-5" />
            </div>
            <h2
              id="data-privacy-heading"
              className="text-[22px] font-bold leading-[1.2] tracking-[-0.02em] text-ink"
            >
              {SETTINGS_PRIVACY_CARD.heading}
            </h2>
          </div>

          <span className="rounded-full border border-border bg-surface-alt px-3 py-1 text-xs font-semibold text-muted">
            {SETTINGS_PRIVACY_CARD.badge}
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted md:text-base">
          {SETTINGS_PRIVACY_CARD.description}
        </p>

        <ul className="mt-5 space-y-2 border-t border-border pt-4">
          {SETTINGS_PRIVACY_CARD.bullets.map((bullet) => (
            <li
              key={bullet}
              className="flex items-start gap-2.5 text-sm text-ink"
            >
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-success"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </article>
    </section>
  );
}
