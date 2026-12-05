"use client";

import { useReducedMotion } from "motion/react";
import { PROFILE_HUB_COPY } from "@/lib/copy/profile";

interface CompletenessBarProps {
  percent: number;
  completedCount: number;
  totalCount: number;
}

export function CompletenessBar({ percent, completedCount, totalCount }: CompletenessBarProps) {
  const prefersReduced = useReducedMotion();
  const copy = PROFILE_HUB_COPY.completeness;

  return (
    <div
      role="region"
      aria-label={copy.regionLabel}
      className="rounded-[12px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold text-ink">{copy.title}</span>
        <span className="text-sm font-semibold text-brand">
          {copy.sectionsRatio(completedCount, totalCount)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={copy.percentAria(percent)}
        className="h-2.5 w-full overflow-hidden rounded-full bg-surface-alt"
      >
        <div
          className="h-full rounded-full bg-brand"
          style={{
            width: `${percent}%`,
            transition: prefersReduced ? "none" : "width 600ms cubic-bezier(.22,1,.36,1)",
          }}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted">
        {percent < 100 ? copy.incompleteHint : copy.completeHint}
      </p>
    </div>
  );
}
