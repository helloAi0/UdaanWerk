"use client";

import { type ReactNode, useRef, useState, useTransition } from "react";
import { X } from "lucide-react";
import { upsertCredential } from "@/app/(app)/profile/credentials/actions";
import { Button } from "@/components/ui/Button";
import { CREDENTIALS_PROFILE_COPY } from "@/lib/copy/profile";

interface CredentialFormProps {
  trigger: ReactNode;
  credentialId?: string;
  defaultValues?: {
    name?: string;
    issuer?: string;
    issued_on?: string;
    expires_on?: string;
    credential_url?: string;
    verification_status?: string;
  };
}

export function CredentialForm({ trigger, credentialId, defaultValues }: CredentialFormProps) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const copy = CREDENTIALS_PROFILE_COPY.form;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    if (credentialId) fd.set("id", credentialId);

    startTransition(async () => {
      const result = await upsertCredential(fd);
      if (!result.success) {
        setError(result.error ?? copy.saveFailedError);
        return;
      }
      setOpen(false);
    });
  };

  const fieldClass = "h-10 w-full rounded-[12px] border border-border bg-surface px-3.5 text-sm text-ink focus:border-brand";
  const labelClass = "mb-1 block text-xs font-medium text-muted";

  return (
    <>
      <div onClick={() => setOpen(true)} className="cursor-pointer">{trigger}</div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cred-form-title"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/40 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div
            ref={dialogRef}
            className="w-full max-w-[520px] rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)]"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 id="cred-form-title" className="text-lg font-bold text-ink">
                {credentialId ? copy.editTitle : copy.addTitle}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={copy.closeAria}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[12px] border border-border text-muted hover:text-ink"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="cred-name" className={labelClass}>{copy.fields.name}</label>
                <input id="cred-name" name="name" type="text" required defaultValue={defaultValues?.name} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="cred-issuer" className={labelClass}>{copy.fields.issuer}</label>
                <input id="cred-issuer" name="issuer" type="text" defaultValue={defaultValues?.issuer} className={fieldClass} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cred-issued" className={labelClass}>{copy.fields.issuedOn}</label>
                  <input id="cred-issued" name="issued_on" type="date" defaultValue={defaultValues?.issued_on ?? undefined} className={fieldClass} />
                </div>
                <div>
                  <label htmlFor="cred-expires" className={labelClass}>{copy.fields.expiresOn}</label>
                  <input id="cred-expires" name="expires_on" type="date" defaultValue={defaultValues?.expires_on ?? undefined} className={fieldClass} />
                </div>
              </div>
              <div>
                <label htmlFor="cred-url" className={labelClass}>{copy.fields.credentialUrl}</label>
                <input id="cred-url" name="credential_url" type="url" placeholder={copy.fields.credentialUrlPlaceholder} defaultValue={defaultValues?.credential_url ?? undefined} className={fieldClass} />
              </div>
              <div>
                <label htmlFor="cred-status" className={labelClass}>{copy.fields.attestation}</label>
                <select id="cred-status" name="verification_status" defaultValue={defaultValues?.verification_status ?? "unverified"} className={fieldClass}>
                  <option value="unverified">{copy.fields.unverifiedOption}</option>
                  <option value="self_attested">{copy.fields.selfAttestedOption}</option>
                </select>
              </div>

              {error && <p role="alert" className="text-sm text-accent-600">{error}</p>}

              <div className="flex gap-3 pt-2">
                <Button type="submit" variant="primary" size="md" disabled={isPending} className="flex-1">
                  {isPending ? copy.submitSaving : copy.submitIdle}
                </Button>
                <Button type="button" variant="ghost" size="md" onClick={() => setOpen(false)} disabled={isPending}>
                  {copy.cancelButton}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
