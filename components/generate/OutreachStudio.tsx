"use client";

import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";
import {
  generateOutreach,
  type OutreachMode,
} from "@/lib/pipeline/outreach";
import type {
  DraftResume,
  IndustryContextOutput,
  JobSignalOutput,
} from "@/lib/pipeline/schemas";

interface OutreachStudioProps {
  draft: DraftResume;
  jobSignals: JobSignalOutput;
  industryCtx: IndustryContextOutput;
  validSourceIds: string[];
}

export function OutreachStudio({
  draft,
  jobSignals,
  industryCtx,
  validSourceIds,
}: OutreachStudioProps) {
  const copy = MILESTONE6_COPY.outreach;
  const [hiringManagerName, setHiringManagerName] = useState("");
  const [company, setCompany] = useState("Target Company");
  const [role, setRole] = useState(jobSignals.title);
  const [mode, setMode] = useState<OutreachMode>("linkedin_dm");
  const [copied, setCopied] = useState(false);

  const validSet = useMemo(() => new Set(validSourceIds), [validSourceIds]);

  const output = useMemo(
    () =>
      generateOutreach({
        draft,
        jobSignals,
        industryCtx,
        target: { hiringManagerName, company: company || "Company", role: role || jobSignals.title, mode },
        validSourceIds: validSet,
      }),
    [draft, jobSignals, industryCtx, hiringManagerName, company, role, mode, validSet]
  );

  const handleCopy = async () => {
    const full = output.subject ? `${output.subject}\n\n${output.body}` : output.body;
    await navigator.clipboard.writeText(full);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const fieldClass =
    "h-10 w-full rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand";

  return (
    <div className="space-y-6">
      <div className="grid gap-4 rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] sm:grid-cols-3">
        <div>
          <label htmlFor="outreach-hm" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.hiringManagerLabel}
          </label>
          <input
            id="outreach-hm"
            type="text"
            value={hiringManagerName}
            onChange={(e) => setHiringManagerName(e.target.value)}
            placeholder={copy.hiringManagerPlaceholder}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="outreach-company" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.companyLabel}
          </label>
          <input
            id="outreach-company"
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor="outreach-role" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.roleLabel}
          </label>
          <input
            id="outreach-role"
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className={fieldClass}
          />
        </div>
      </div>

      <div role="tablist" className="flex flex-wrap gap-2">
        {(["linkedin_dm", "cold_email", "referral_request"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setCopied(false);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              mode === m
                ? "bg-brand text-surface"
                : "border border-border bg-surface text-muted hover:text-ink"
            }`}
          >
            {copy.modeLabels[m]}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-4 lg:col-span-7">
          {output.subject && (
            <div>
              <p className="text-xs font-semibold uppercase text-muted">
                {copy.subjectLabel}
              </p>
              <p className="mt-1 text-sm font-medium text-ink">{output.subject}</p>
            </div>
          )}
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">
            {output.body}
          </pre>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-xs text-muted">
              {output.body.length} chars · {output.body.trim().split(/\s+/).length} words
            </span>
            <Button type="button" variant="primary" size="sm" onClick={handleCopy}>
              {copied ? (
                <Check aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Copy aria-hidden="true" className="h-4 w-4" />
              )}
              {copied ? copy.copiedButton : copy.copyButton}
            </Button>
          </div>
        </div>

        <div className="rounded-[16px] border border-border bg-surface p-5 shadow-[var(--shadow-card)] space-y-3 lg:col-span-5">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">
            {copy.provenanceHeading}
          </h2>
          {output.evidenceRefs.map((ev, i) => (
            <div
              key={i}
              className="rounded-[12px] border border-border bg-surface-alt/60 p-3 text-xs text-ink"
            >
              <span className="font-mono text-[11px] text-muted">
                {ev.kind}:{ev.locator}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
