"use client";

import { useState } from "react";
import { AlertTriangle, BookmarkPlus, CheckCircle2, Download, Loader2, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GENERATE_COPY } from "@/lib/copy/generate";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";
import { createApplication } from "@/app/(app)/applications/actions";
import type {
  AuditReport,
  DraftResume,
  JobSignalOutput,
  RegionMode,
} from "@/lib/pipeline/schemas";
import type { PipelineProgressEvent } from "@/lib/pipeline/runner";

interface PreviousGenerationSummary {
  score: number | null;
  bulletCount: number;
}

interface GenerateWorkbenchProps {
  defaultRegion: RegionMode;
  locale: string;
  previousGeneration: PreviousGenerationSummary | null;
}

type ResultTab = "parser" | "keywords" | "provenance" | "diff";

export function GenerateWorkbench({
  defaultRegion,
  locale,
  previousGeneration,
}: GenerateWorkbenchProps) {
  const [jdText, setJdText] = useState("");
  const [templateId, setTemplateId] = useState<string>(GENERATE_COPY.form.templates[0].id);
  const [regionMode, setRegionMode] = useState<RegionMode>(defaultRegion);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<PipelineProgressEvent[]>([]);

  const [generationId, setGenerationId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftResume | null>(null);
  const [audit, setAudit] = useState<AuditReport | null>(null);
  const [jobSignals, setJobSignals] = useState<JobSignalOutput | null>(null);
  const [activeTab, setActiveTab] = useState<ResultTab>("parser");
  const [addedKeywords, setAddedKeywords] = useState<string[]>([]);
  const [tracked, setTracked] = useState(false);

  const handleTrackApplication = async () => {
    if (!generationId || tracked) return;
    const res = await createApplication({
      company: "Target Company",
      role: jobSignals?.title ?? draft?.basics.label ?? "Role",
      generation_id: generationId,
      status: "saved",
    });
    if (res.success) setTracked(true);
  };

  const hasUnresolved = draft?.provenance.some((p) => p.unresolved) ?? false;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setEvents([]);
    setDraft(null);
    setAudit(null);
    setGenerationId(null);
    setAddedKeywords([]);
    setIsRunning(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jdText, templateId, regionMode, locale }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Failed to start generation.");
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Streaming not supported.");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";

        for (const chunk of chunks) {
          const eventMatch = chunk.match(/^event:\s*(.+)$/m);
          const dataMatch = chunk.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;
          const evType = eventMatch[1]!.trim();
          const payload = JSON.parse(dataMatch[1]!);

          if (evType === "progress") {
            setEvents((prev) => [...prev, payload as PipelineProgressEvent]);
          } else if (evType === "result") {
            setGenerationId(payload.generationId);
            setDraft(payload.draft as DraftResume);
            setAudit(payload.audit as AuditReport);
            setJobSignals(payload.jobSignals as JobSignalOutput);
          } else if (evType === "error") {
            throw new Error(payload.message ?? "Generation error.");
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setIsRunning(false);
    }
  };

  const handleAddKeyword = (kw: string) => {
    if (!draft || addedKeywords.includes(kw)) return;
    setAddedKeywords((prev) => [...prev, kw]);
    setDraft({
      ...draft,
      skills:
        draft.skills.length > 0
          ? draft.skills.map((s, idx) =>
              idx === 0 ? { ...s, items: [...s.items, kw] } : s
            )
          : [{ category: "Added Keywords", items: [kw] }],
    });
  };

  const fieldClass =
    "w-full rounded-[12px] border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand";

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleGenerate}
        className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] md:p-6"
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="jd-text" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
              {GENERATE_COPY.form.jdLabel}
            </label>
            <textarea
              id="jd-text"
              required
              minLength={40}
              rows={6}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder={GENERATE_COPY.form.jdPlaceholder}
              className={`${fieldClass} resize-y`}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="template-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                {GENERATE_COPY.form.templateLabel}
              </label>
              <select
                id="template-select"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className={fieldClass}
              >
                {GENERATE_COPY.form.templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="region-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                {GENERATE_COPY.form.regionLabel}
              </label>
              <select
                id="region-select"
                value={regionMode}
                onChange={(e) => setRegionMode(e.target.value as RegionMode)}
                className={fieldClass}
              >
                {GENERATE_COPY.form.regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-accent-600">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" disabled={isRunning || jdText.trim().length < 40}>
            {isRunning ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            ) : (
              <Sparkles aria-hidden="true" className="h-4 w-4" />
            )}
            {isRunning ? GENERATE_COPY.form.generatingButton : GENERATE_COPY.form.generateButton}
          </Button>
        </div>
      </form>

      {events.length > 0 && (
        <div
          aria-live="polite"
          className="rounded-[12px] border border-border bg-surface-alt/70 px-4 py-3"
        >
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
            {GENERATE_COPY.progress.heading}
          </p>
          <ul className="flex flex-wrap gap-3 text-xs text-ink">
            {events.map((ev, i) => (
              <li key={i} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1">
                <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-success" />
                <span>{GENERATE_COPY.progress.stages[ev.stage]}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {draft && audit && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Resume Preview */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">
                {GENERATE_COPY.result.previewHeading}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {generationId && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={tracked}
                      onClick={handleTrackApplication}
                    >
                      <BookmarkPlus aria-hidden="true" className="h-4 w-4" />
                      {tracked
                        ? MILESTONE6_COPY.generateActions.trackedLabel
                        : MILESTONE6_COPY.generateActions.trackButton}
                    </Button>
                    <Button
                      href={`/generate/${generationId}/cover-letter`}
                      variant="outline"
                      size="sm"
                    >
                      {MILESTONE6_COPY.generateActions.coverLetterLink}
                    </Button>
                    <Button
                      href={`/generate/${generationId}/outreach`}
                      variant="outline"
                      size="sm"
                    >
                      <Mail aria-hidden="true" className="h-4 w-4" />
                      {MILESTONE6_COPY.generateActions.outreachLink}
                    </Button>
                  </>
                )}
                {generationId && !hasUnresolved ? (
                  <>
                    <Button
                      href={`/api/generate/${generationId}/export?format=pdf&region=${regionMode}`}
                      variant="primary"
                      size="sm"
                    >
                      <Download aria-hidden="true" className="h-4 w-4" />
                      {GENERATE_COPY.result.exportPdf}
                    </Button>
                    <Button
                      href={`/api/generate/${generationId}/export?format=docx&region=${regionMode}`}
                      variant="outline"
                      size="sm"
                    >
                      <Download aria-hidden="true" className="h-4 w-4" />
                      {GENERATE_COPY.result.exportDocx}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button type="button" variant="primary" size="sm" disabled>
                      {GENERATE_COPY.result.exportPdf}
                    </Button>
                    <Button type="button" variant="outline" size="sm" disabled>
                      {GENERATE_COPY.result.exportDocx}
                    </Button>
                  </>
                )}
              </div>
            </div>

            {hasUnresolved && (
              <div role="alert" className="flex items-center gap-2 rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>{GENERATE_COPY.result.exportBlockedNotice}</span>
              </div>
            )}

            <article className="rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] space-y-5">
              <header className="border-b border-border pb-4">
                <h3 className="text-xl font-bold text-ink">{draft.basics.name}</h3>
                <p className="text-sm font-medium text-brand">{draft.basics.label}</p>
                <p className="mt-1 text-xs text-muted">
                  {[draft.basics.email, draft.basics.location].filter(Boolean).join(" · ")}
                </p>
                {draft.basics.summary && (
                  <p className="mt-3 text-sm leading-relaxed text-ink">{draft.basics.summary}</p>
                )}
              </header>

              {draft.work.length > 0 && (
                <section className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-brand">
                    {GENERATE_COPY.result.breakdownLabels.sections}
                  </h4>
                  {draft.work.map((w, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-semibold text-ink">
                          {w.position} — {w.company}
                        </span>
                        <span className="text-xs text-muted">
                          {w.startDate} – {w.endDate}
                        </span>
                      </div>
                      <ul className="list-disc pl-5 text-sm text-ink space-y-1">
                        {w.bullets.map((b) => (
                          <li key={b.bulletId}>{b.text}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </section>
              )}

              {draft.projects.length > 0 && (
                <section className="space-y-2">
                  {draft.projects.map((p, idx) => (
                    <div key={idx} className="space-y-1">
                      <p className="text-sm font-semibold text-ink">{p.name}</p>
                      <ul className="list-disc pl-5 text-sm text-ink space-y-1">
                        {p.bullets.map((b) => (
                          <li key={b.bulletId}>{b.text}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </section>
              )}

              {draft.skills.length > 0 && (
                <section className="space-y-1">
                  {draft.skills.map((s, idx) => (
                    <p key={idx} className="text-sm text-ink">
                      <span className="font-semibold">{s.category}: </span>
                      {s.items.join(", ")}
                    </p>
                  ))}
                </section>
              )}

              {draft.regionExtras?.declaration && (
                <section className="border-t border-border pt-3 text-xs text-muted">
                  {draft.regionExtras.declaration}
                </section>
              )}
            </article>
          </div>

          {/* Right: ATS Gauge + Audit Tabs */}
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-ink">
                  {GENERATE_COPY.result.atsScoreLabel}
                </span>
                <span className="text-3xl font-bold text-brand">
                  {audit.atsScore}/100
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {(
                  [
                    ["sections", audit.breakdown.sections, 25],
                    ["keywords", audit.breakdown.keywords, 35],
                    ["formatting", audit.breakdown.formatting, 20],
                    ["readability", audit.breakdown.readability, 20],
                  ] as const
                ).map(([key, val, max]) => (
                  <div key={key} className="space-y-1">
                    <div className="flex justify-between text-xs text-muted">
                      <span>{GENERATE_COPY.result.breakdownLabels[key]}</span>
                      <span>
                        {val}/{max}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt">
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${Math.round((val / max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
              <div role="tablist" className="mb-4 flex flex-wrap gap-1.5 border-b border-border pb-3">
                {(["parser", "keywords", "provenance", "diff"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab}
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      activeTab === tab
                        ? "bg-brand text-surface"
                        : "bg-surface-alt text-muted hover:text-ink"
                    }`}
                  >
                    {GENERATE_COPY.result.tabs[tab]}
                  </button>
                ))}
              </div>

              {activeTab === "parser" && (
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted">
                      {GENERATE_COPY.result.parser.sectionsLabel}
                    </p>
                    <p className="mt-1 text-ink">
                      {audit.extractedParserPreview.sectionsDetected.join(", ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted">
                      {GENERATE_COPY.result.parser.skillsLabel}
                    </p>
                    <p className="mt-1 text-ink">
                      {audit.extractedParserPreview.extractedSkills.join(", ") || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted">
                      {GENERATE_COPY.result.parser.warningsLabel}
                    </p>
                    <p className="mt-1 text-muted">
                      {audit.extractedParserPreview.warnings.join("; ") ||
                        GENERATE_COPY.result.parser.noWarnings}
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "keywords" && (
                <div className="space-y-2">
                  {audit.missingKeywords.length === 0 ? (
                    <p className="text-sm text-muted">{GENERATE_COPY.result.keywords.empty}</p>
                  ) : (
                    <ul className="flex flex-wrap gap-2">
                      {audit.missingKeywords.map((kw) => {
                        const added = addedKeywords.includes(kw);
                        return (
                          <li key={kw} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-alt px-3 py-1 text-xs">
                            <span className="font-medium text-ink">{kw}</span>
                            <button
                              type="button"
                              disabled={added}
                              onClick={() => handleAddKeyword(kw)}
                              className="font-semibold text-brand hover:underline disabled:text-success"
                            >
                              {added
                                ? GENERATE_COPY.result.keywords.addedLabel
                                : GENERATE_COPY.result.keywords.addCta}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "provenance" && (
                <div className="space-y-2.5">
                  {draft.provenance.length === 0 ? (
                    <p className="text-sm text-muted">{GENERATE_COPY.result.provenance.empty}</p>
                  ) : (
                    draft.provenance.map((p) => (
                      <div
                        key={p.bulletId}
                        className={`rounded-[12px] border p-3 text-xs ${
                          p.unresolved
                            ? "border-red-300 bg-red-50 text-red-900"
                            : "border-border bg-surface-alt/60 text-ink"
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted">
                            {p.evidence.kind}:{p.evidence.locator}
                          </span>
                          <span className="font-semibold">
                            {p.unresolved
                              ? GENERATE_COPY.result.provenance.unresolvedBadge
                              : GENERATE_COPY.result.provenance.resolvedBadge}
                          </span>
                        </div>
                        <p>{p.text}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === "diff" && (
                <div className="space-y-2 text-sm text-ink">
                  {!previousGeneration || previousGeneration.score === null ? (
                    <p className="text-muted">{GENERATE_COPY.result.diff.noPrevious}</p>
                  ) : (
                    <>
                      <p>
                        {GENERATE_COPY.result.diff.scoreDelta(
                          previousGeneration.score,
                          audit.atsScore
                        )}
                      </p>
                      <p>
                        {GENERATE_COPY.result.diff.bulletCountDelta(
                          previousGeneration.bulletCount,
                          draft.provenance.length
                        )}
                      </p>
                      {jobSignals && (
                        <p className="text-xs text-muted">{jobSignals.title}</p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
