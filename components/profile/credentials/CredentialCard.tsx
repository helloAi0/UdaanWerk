"use client";

import { useState, useTransition } from "react";
import { BadgeCheck, Star, Trash2 } from "lucide-react";
import {
  deleteCredential,
  toggleResumePick,
  verifyCredential,
} from "@/app/(app)/profile/credentials/actions";
import { Button } from "@/components/ui/Button";
import { CREDENTIALS_PROFILE_COPY } from "@/lib/copy/profile";
import type { Database } from "@/lib/supabase/database.types";

type Credential = Database["public"]["Tables"]["credentials"]["Row"];

interface CredentialCardProps {
  credential: Credential;
  isPick: boolean;
  pickCount: number;
}

const copy = CREDENTIALS_PROFILE_COPY.card;

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  verified: { label: copy.badges.verified, className: "bg-emerald-50 border-emerald-200 text-emerald-700" },
  self_attested: { label: copy.badges.self_attested, className: "bg-amber-50 border-amber-200 text-amber-700" },
  unverified: { label: copy.badges.unverified, className: "bg-surface-alt border-border text-muted" },
};

export function CredentialCard({ credential, isPick, pickCount }: CredentialCardProps) {
  const [isPending, startTransition] = useTransition();
  const [localError, setLocalError] = useState<string | null>(null);

  const badge = STATUS_BADGE[credential.verification_status] ?? STATUS_BADGE["unverified"]!;
  const canAddPick = !isPick && pickCount < 5;

  const handleTogglePick = () => {
    setLocalError(null);
    startTransition(async () => {
      const result = await toggleResumePick(credential.id);
      if (!result.success) setLocalError(result.error ?? copy.pickUpdateFailed);
    });
  };

  const handleVerify = () => {
    startTransition(async () => {
      await verifyCredential(credential.id);
    });
  };

  const handleDelete = () => {
    if (!confirm(copy.deleteConfirm(credential.name))) return;
    startTransition(async () => {
      await deleteCredential(credential.id);
    });
  };

  return (
    <article
      aria-label={credential.name}
      className={`rounded-[12px] border p-4 transition-all ${
        isPick ? "border-brand/30 bg-brand/5" : "border-border bg-surface"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold text-ink">{credential.name}</p>
            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badge.className}`}>
              {credential.verification_status === "verified" && (
                <BadgeCheck aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {badge.label}
            </span>
            {isPick && (
              <span className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                <Star aria-hidden="true" className="h-3 w-3 fill-current" />
                {copy.resumePickBadge}
              </span>
            )}
          </div>

          {credential.issuer && (
            <p className="mt-0.5 text-sm text-muted">{credential.issuer}</p>
          )}

          <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted">
            {credential.issued_on && <span>{copy.issuedPrefix} {credential.issued_on}</span>}
            {credential.expires_on && <span>{copy.expiresPrefix} {credential.expires_on}</span>}
          </div>

          {localError && (
            <p role="alert" className="mt-1.5 text-xs text-accent-600">{localError}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {credential.credential_url && credential.verification_status !== "verified" && (
            <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={handleVerify}>
              {copy.verifyButton}
            </Button>
          )}

          <Button
            type="button"
            variant={isPick ? "outline" : "ghost"}
            size="sm"
            disabled={isPending || (!isPick && !canAddPick)}
            onClick={handleTogglePick}
            aria-label={isPick ? copy.removePickAria : copy.addPickAria}
            title={!isPick && !canAddPick ? copy.maxPicksTitle : undefined}
          >
            <Star aria-hidden="true" className={`h-4 w-4 ${isPick ? "fill-brand text-brand" : ""}`} />
            {isPick ? copy.unpickButton : copy.pickButton}
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={handleDelete}
            aria-label={copy.deleteAria(credential.name)}
          >
            <Trash2 aria-hidden="true" className="h-4 w-4 text-muted" />
          </Button>
        </div>
      </div>
    </article>
  );
}
