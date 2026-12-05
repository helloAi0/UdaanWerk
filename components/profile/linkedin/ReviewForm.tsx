"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { confirmLinkedIn } from "@/app/(app)/profile/linkedin/actions";
import { Button } from "@/components/ui/Button";
import { LINKEDIN_PROFILE_COPY } from "@/lib/copy/profile";
import type { LinkedInDraft } from "@/lib/linkedin/transform";

interface ReviewFormProps {
  uploadId: string;
  draft: LinkedInDraft | null;
}

export function ReviewForm({ uploadId, draft }: ReviewFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(draft?.basics.name ?? "");
  const [label, setLabel] = useState(draft?.basics.label ?? "");
  const [email, setEmail] = useState(draft?.basics.email ?? "");
  const [location, setLocation] = useState(draft?.basics.location ?? "");
  const [summary, setSummary] = useState(draft?.basics.summary ?? "");
  const [work] = useState(draft?.work ?? []);
  const [education] = useState(draft?.education ?? []);
  const [certificates] = useState(draft?.certificates ?? []);

  const copy = LINKEDIN_PROFILE_COPY.review;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(copy.nameRequiredError);
      return;
    }
    setError(null);

    startTransition(async () => {
      const fd = new FormData();
      fd.set("upload_id", uploadId);
      fd.set("name", name);
      fd.set("label", label);
      fd.set("email", email);
      fd.set("location", location);
      fd.set("summary", summary);
      fd.set("work", JSON.stringify(work));
      fd.set("education", JSON.stringify(education));
      fd.set("certificates", JSON.stringify(certificates));

      const result = await confirmLinkedIn(fd);
      if (!result.success) {
        setError(result.error ?? copy.saveFailedError);
        return;
      }
      router.push("/profile/linkedin");
    });
  };

  const fieldClass = "h-10 w-full rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand";
  const labelClass = "mb-1 block text-xs font-medium text-muted";

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <fieldset className="rounded-[16px] border border-border bg-surface p-5 md:p-6">
        <legend className="mb-4 text-sm font-semibold text-ink">{copy.basicLegend}</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="li-name" className={labelClass}>{copy.fields.name}</label>
            <input
              id="li-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={fieldClass}
              aria-required="true"
            />
          </div>
          <div>
            <label htmlFor="li-label" className={labelClass}>{copy.fields.label}</label>
            <input id="li-label" type="text" value={label} onChange={(e) => setLabel(e.target.value)} className={fieldClass} />
          </div>
          <div>
            <label htmlFor="li-email" className={labelClass}>{copy.fields.email}</label>
            <input id="li-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass} />
          </div>
          <div>
            <label htmlFor="li-location" className={labelClass}>{copy.fields.location}</label>
            <input id="li-location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} className={fieldClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="li-summary" className={labelClass}>{copy.fields.summary}</label>
            <textarea
              id="li-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-[12px] border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand resize-y"
            />
          </div>
        </div>
      </fieldset>

      {work.length > 0 && (
        <fieldset className="rounded-[16px] border border-border bg-surface p-5 md:p-6">
          <legend className="mb-4 text-sm font-semibold text-ink">{copy.workLegend(work.length)}</legend>
          <div className="space-y-3">
            {work.map((w, i) => (
              <div key={i} className="rounded-[12px] border border-border bg-surface-alt/60 px-4 py-3 text-sm">
                <p className="font-medium text-ink">{w.position} @ {w.company}</p>
                <p className="text-muted">{w.startDate} – {w.endDate ?? copy.presentLabel}</p>
                {w.summary && <p className="mt-1 text-muted line-clamp-2">{w.summary}</p>}
              </div>
            ))}
          </div>
        </fieldset>
      )}

      {education.length > 0 && (
        <fieldset className="rounded-[16px] border border-border bg-surface p-5 md:p-6">
          <legend className="mb-4 text-sm font-semibold text-ink">{copy.educationLegend(education.length)}</legend>
          <div className="space-y-3">
            {education.map((e, i) => (
              <div key={i} className="rounded-[12px] border border-border bg-surface-alt/60 px-4 py-3 text-sm">
                <p className="font-medium text-ink">{e.institution}</p>
                <p className="text-muted">{[e.studyType, e.area].filter(Boolean).join(", ")}</p>
              </div>
            ))}
          </div>
        </fieldset>
      )}

      {certificates.length > 0 && (
        <fieldset className="rounded-[16px] border border-border bg-surface p-5 md:p-6">
          <legend className="mb-4 text-sm font-semibold text-ink">{copy.certificationsLegend(certificates.length)}</legend>
          <div className="space-y-2">
            {certificates.map((c, i) => (
              <div key={i} className="rounded-[12px] border border-border bg-surface-alt/60 px-4 py-2.5 text-sm">
                <p className="font-medium text-ink">{c.name}</p>
                {c.issuer && <p className="text-muted">{c.issuer}</p>}
              </div>
            ))}
          </div>
        </fieldset>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-accent-600">{error}</p>
      )}

      <div className="flex flex-wrap gap-3 border-t border-border pt-4">
        <Button type="submit" variant="primary" size="lg" disabled={isPending}>
          {isPending ? copy.submitSaving : copy.submitIdle}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => router.back()}
          disabled={isPending}
        >
          {copy.cancelButton}
        </Button>
      </div>
    </form>
  );
}
