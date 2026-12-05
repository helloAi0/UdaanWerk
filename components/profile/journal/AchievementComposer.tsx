"use client";

import { useEffect, useOptimistic, useRef, useTransition } from "react";
import { Plus } from "lucide-react";
import { createAchievement } from "@/app/(app)/profile/journal/actions";
import { Button } from "@/components/ui/Button";
import { JOURNAL_PROFILE_COPY } from "@/lib/copy/profile";

export function AchievementComposer() {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [, startTransition] = useTransition();
  const [optimisticItems, addOptimistic] = useOptimistic<string[], string>(
    [],
    (state, newText) => [newText, ...state]
  );

  // Keyboard shortcut: N to focus
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === "n" && target.tagName !== "INPUT" && target.tagName !== "TEXTAREA" && !e.ctrlKey && !e.metaKey) {
        formRef.current?.querySelector<HTMLElement>("[name='raw_text']")?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const text = (fd.get("raw_text") as string)?.trim();
    if (!text) return;

    addOptimistic(text);
    formRef.current?.reset();

    startTransition(async () => {
      await createAchievement(fd);
    });
  };

  const copy = JOURNAL_PROFILE_COPY.composer;
  const today = new Date().toISOString().split("T")[0]!;
  const fieldClass = "h-10 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand";

  return (
    <div>
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
        aria-label={copy.formAria}
      >
        <div className="flex flex-wrap items-start gap-3">
          <input
            name="occurred_on"
            type="date"
            defaultValue={today}
            required
            aria-label={copy.dateAria}
            className={`${fieldClass} w-[160px] shrink-0`}
          />
          <textarea
            name="raw_text"
            required
            placeholder={copy.textPlaceholder}
            rows={2}
            className="min-w-0 flex-1 rounded-[12px] border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand resize-none"
            aria-label={copy.textAria}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                (e.currentTarget.closest("form") as HTMLFormElement)?.requestSubmit();
              }
            }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input
            name="tags"
            type="text"
            placeholder={copy.tagsPlaceholder}
            className={`${fieldClass} flex-1 min-w-[180px]`}
            aria-label={copy.tagsAria}
          />
          <Button type="submit" variant="primary" size="sm">
            <Plus aria-hidden="true" className="h-4 w-4" />
            {copy.addButton}
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted">
          {copy.tipBeforeKey}
          <kbd className="rounded border border-border bg-surface-alt px-1 py-0.5 font-mono text-xs">{copy.tipKey}</kbd>
          {copy.tipAfterKey}
        </p>
      </form>

      {optimisticItems.length > 0 && (
        <ul className="mt-3 space-y-2" aria-label={copy.justAddedAria}>
          {optimisticItems.map((text, i) => (
            <li
              key={i}
              className="rounded-[12px] border border-brand/30 bg-brand/5 px-4 py-2.5 text-sm text-ink opacity-70"
            >
              {text}
              <span className="ml-2 text-xs text-muted">{copy.savingSuffix}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
