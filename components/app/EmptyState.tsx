import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

interface EmptyStateProps {
  icon: ReactNode;
  headline: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
}

export function EmptyState({
  icon,
  headline,
  description,
  ctaLabel,
  ctaHref,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-[16px] border border-border bg-surface px-6 py-14 text-center shadow-[var(--shadow-card)] md:px-10">
      <div
        aria-hidden="true"
        className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-brand/8 text-brand"
      >
        {icon}
      </div>
      <h2 className="text-[22px] font-bold leading-[1.2] tracking-[-0.02em] text-ink">
        {headline}
      </h2>
      <p className="mt-2 max-w-[460px] text-sm leading-relaxed text-muted md:text-base">
        {description}
      </p>
      <div className="mt-6">
        <Button href={ctaHref} variant="primary" size="md">
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}
