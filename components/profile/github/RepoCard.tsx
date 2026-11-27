"use client";

import { useTransition } from "react";
import { CheckCircle2, GitBranch, Star, X } from "lucide-react";
import { confirmProjectDraft, dismissProjectDraft } from "@/app/(app)/profile/github/actions";
import { Button } from "@/components/ui/Button";
import type { ProjectDraft } from "@/lib/github/transform";

interface RepoCardProps {
  sourceId: string;
  draft: ProjectDraft;
  confirmed: boolean;
}

export function RepoCard({ sourceId, draft, confirmed }: RepoCardProps) {
  const [isPending, startTransition] = useTransition();

  const handleConfirm = () => {
    startTransition(async () => {
      await confirmProjectDraft(sourceId, draft.source_repo_id);
    });
  };

  const handleDismiss = () => {
    startTransition(async () => {
      await dismissProjectDraft(sourceId, draft.source_repo_id);
    });
  };

  return (
    <article
      aria-label={`Repository: ${draft.name}`}
      className={`rounded-[12px] border p-4 transition-all ${
        confirmed
          ? "border-emerald-200 bg-emerald-50/50"
          : "border-border bg-surface"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <GitBranch
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-muted"
            />
            <a
              href={draft.url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink hover:underline"
            >
              {draft.name}
            </a>
            {draft.primary_language && (
              <span className="rounded-full border border-border bg-surface-alt px-2 py-0.5 text-xs font-medium text-muted">
                {draft.primary_language}
              </span>
            )}
            {draft.is_fork && (
              <span className="rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-medium text-amber-700">
                Fork
              </span>
            )}
            {confirmed && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
                Confirmed
              </span>
            )}
          </div>

          {draft.description && (
            <p className="mt-1.5 text-sm text-muted">{draft.description}</p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Star aria-hidden="true" className="h-3.5 w-3.5" />
              {draft.stars}
            </span>
            {draft.topics.slice(0, 4).map((t) => (
              <span
                key={t}
                className="rounded-full bg-brand/8 px-2 py-0.5 text-xs text-brand"
              >
                {t}
              </span>
            ))}
          </div>

          {draft.readme_excerpt && !confirmed && (
            <p className="mt-2 line-clamp-2 text-xs text-muted">
              {draft.readme_excerpt}
            </p>
          )}
        </div>

        {!confirmed && (
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleDismiss}
              disabled={isPending}
              aria-label={`Dismiss ${draft.name}`}
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleConfirm}
              disabled={isPending}
              aria-label={`Confirm ${draft.name}`}
            >
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              Confirm
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
