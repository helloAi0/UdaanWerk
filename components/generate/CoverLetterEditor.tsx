"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, Download, RefreshCw, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";
import type { CoverLetterDraft } from "@/lib/pipeline/cover-letter";
import {
  regenerateCoverLetter,
  saveCoverLetterEdits,
} from "@/app/(app)/generate/[id]/cover-letter/actions";

interface CoverLetterEditorProps {
  generationId: string;
  coverLetterId?: string;
  initialDraft: CoverLetterDraft;
  regionMode: string;
}

export function CoverLetterEditor({
  generationId,
  coverLetterId,
  initialDraft,
  regionMode,
}: CoverLetterEditorProps) {
  const [draft, setDraft] = useState<CoverLetterDraft>(initialDraft);
  const [company, setCompany] = useState(initialDraft.company);
  const [isPending, startTransition] = useTransition();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const copy = MILESTONE6_COPY.coverLetter;
  const blocked =
    draft.paragraphs.some((p) => p.unresolved) || draft.clichesFound.length > 0;

  const updateParagraph = (idx: number, text: string) => {
    const updated = draft.paragraphs.map((p, i) =>
      i === idx ? { ...p, text } : p
    );
    const words = [
      draft.salutation,
      ...updated.map((p) => p.text),
      draft.signOff,
    ]
      .join(" ")
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    setDraft({ ...draft, paragraphs: updated, wordCount: words });
  };

  const handleRegenerate = () => {
    setStatusMsg(null);
    startTransition(async () => {
      const res = await regenerateCoverLetter({ generationId, company });
      if (res.success && res.draft) {
        setDraft(res.draft);
      } else if (res.error) {
        setStatusMsg(res.error);
      }
    });
  };

  const handleSave = () => {
    setStatusMsg(null);
    startTransition(async () => {
      const res = await saveCoverLetterEdits({
        generationId,
        coverLetterId,
        draft: { ...draft, company },
      });
      if (res.success && res.draft) {
        setDraft(res.draft);
      } else if (res.error) {
        setStatusMsg(res.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-[16px] border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label
              htmlFor="cl-company"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              {copy.companyLabel}
            </label>
            <input
              id="cl-company"
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder={copy.companyPlaceholder}
              className="h-10 rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={handleRegenerate}
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            {copy.regenerateButton}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={isPending}
            onClick={handleSave}
          >
            <Save aria-hidden="true" className="h-4 w-4" />
            Save
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {!blocked ? (
            <>
              <Button
                href={`/api/generate/${generationId}/cover-letter/export?format=pdf&region=${regionMode}`}
                variant="primary"
                size="sm"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                {copy.exportPdf}
              </Button>
              <Button
                href={`/api/generate/${generationId}/cover-letter/export?format=docx&region=${regionMode}`}
                variant="outline"
                size="sm"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                {copy.exportDocx}
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="primary" size="sm" disabled>
                {copy.exportPdf}
              </Button>
              <Button type="button" variant="outline" size="sm" disabled>
                {copy.exportDocx}
              </Button>
            </>
          )}
        </div>
      </div>

      {blocked && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{copy.blockedBanner}</span>
        </div>
      )}

      {draft.clichesFound.length > 0 && (
        <p role="alert" className="text-sm font-medium text-accent-600">
          {copy.clicheWarning(draft.clichesFound)}
        </p>
      )}

      {statusMsg && (
        <p role="alert" className="text-sm font-medium text-accent-600">
          {statusMsg}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Editable paragraphs */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
              {copy.editorHeading}
            </h2>
            <span className="text-xs text-muted">
              {copy.wordCountLabel(draft.wordCount)}
            </span>
          </div>

          {draft.paragraphs.map((p, idx) => (
            <div key={p.paragraphId} className="space-y-1.5">
              <textarea
                rows={4}
                value={p.text}
                onChange={(e) => updateParagraph(idx, e.target.value)}
                aria-label={`Paragraph ${idx + 1}`}
                className="w-full rounded-[12px] border border-border bg-surface p-3.5 text-sm leading-relaxed text-ink focus:border-brand resize-y"
              />
            </div>
          ))}
        </div>

        {/* Right: Letterhead preview + Provenance */}
        <div className="space-y-5 lg:col-span-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
            {copy.previewHeading}
          </h2>
          <article className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
            <header className="border-b-2 border-brand pb-3">
              <h3 className="text-lg font-bold text-ink">{draft.candidateName}</h3>
              <p className="text-xs text-muted">
                {draft.role}
                {draft.candidateEmail ? ` · ${draft.candidateEmail}` : ""}
              </p>
            </header>
            <p className="text-sm text-ink">{draft.salutation}</p>
            {draft.paragraphs.map((p) => (
              <p key={p.paragraphId} className="text-sm leading-relaxed text-ink">
                {p.text}
              </p>
            ))}
            <p className="pt-2 text-sm text-ink">
              {draft.signOff}
              <br />
              <strong>{draft.candidateName}</strong>
            </p>
          </article>

          <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
              {copy.provenanceHeading}
            </h3>
            {draft.paragraphs.map((p) => (
              <div
                key={p.paragraphId}
                className={`rounded-[12px] border p-3 text-xs ${
                  p.unresolved
                    ? "border-red-300 bg-red-50 text-red-900"
                    : "border-border bg-surface-alt/60 text-ink"
                }`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-muted">
                    {p.evidence.map((e) => `${e.kind}:${e.locator}`).join(", ")}
                  </span>
                  <span className="font-semibold">
                    {p.unresolved ? copy.unresolvedBadge : copy.resolvedBadge}
                  </span>
                </div>
                <p className="line-clamp-2">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
