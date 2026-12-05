"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteAchievement } from "@/app/(app)/profile/journal/actions";
import { JOURNAL_PROFILE_COPY } from "@/lib/copy/profile";

interface AchievementItem {
  id: string;
  occurred_on: string | null;
  raw_text: string;
  tags: string[] | null;
  created_at: string;
}

interface AchievementGroupProps {
  monthLabel: string;
  items: AchievementItem[];
}

export function AchievementGroup({ monthLabel, items }: AchievementGroupProps) {
  return (
    <section aria-labelledby={`month-${monthLabel.replace(/\s/g, "-")}`}>
      <h2
        id={`month-${monthLabel.replace(/\s/g, "-")}`}
        className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted"
      >
        {monthLabel}
      </h2>
      <ul className="space-y-3">
        {items.map((item) => (
          <AchievementItem key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

function AchievementItem({ item }: { item: AchievementItem }) {
  const [isPending, startTransition] = useTransition();
  const copy = JOURNAL_PROFILE_COPY.group;

  const handleDelete = () => {
    if (!confirm(copy.deleteConfirm)) return;
    startTransition(async () => {
      await deleteAchievement(item.id);
    });
  };

  return (
    <li className={`group rounded-[12px] border border-border bg-surface p-4 transition-opacity ${isPending ? "opacity-40" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-relaxed text-ink">{item.raw_text}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {item.occurred_on && (
              <span className="text-xs text-muted">
                {new Date(item.occurred_on).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            )}
            {(item.tags ?? []).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-brand/8 px-2 py-0.5 text-xs font-medium text-brand"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          aria-label={copy.deleteAria}
          className="mt-0.5 shrink-0 rounded-[8px] p-1.5 text-muted opacity-0 transition-opacity hover:text-accent-600 group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Trash2 aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </li>
  );
}
