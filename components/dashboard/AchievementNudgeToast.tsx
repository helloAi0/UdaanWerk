"use client";

import { useState } from "react";
import { Award, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";

export function AchievementNudgeToast({ shouldShow }: { shouldShow: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  const copy = MILESTONE6_COPY.dashboard;

  if (!shouldShow || dismissed) return null;

  return (
    <aside
      role="status"
      aria-label={copy.nudgeTitle}
      className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-brand/25 bg-brand/5 p-4"
    >
      <div className="flex items-start gap-3">
        <Award aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <div>
          <p className="text-sm font-semibold text-ink">{copy.nudgeTitle}</p>
          <p className="mt-0.5 text-xs text-muted">{copy.nudgeBody}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button href="/profile/journal" variant="primary" size="sm">
          {copy.nudgeCta}
        </Button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={copy.nudgeDismiss}
          className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-muted hover:text-ink"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
