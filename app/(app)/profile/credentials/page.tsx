import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { CredentialCard } from "@/components/profile/credentials/CredentialCard";
import { CredentialForm } from "@/components/profile/credentials/CredentialForm";
import { CREDENTIALS_PROFILE_COPY } from "@/lib/copy/profile";

export const dynamic = "force-dynamic";

export default async function CredentialsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [credentialsRes, picksRes] = await Promise.all([
    supabase.from("credentials").select("*").eq("user_id", user.id).order("issued_on", { ascending: false }),
    supabase.from("resume_picks").select("credential_id").eq("user_id", user.id),
  ]);

  const credentials = credentialsRes.data ?? [];
  const pickIds = new Set((picksRes.data ?? []).map((p) => p.credential_id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {CREDENTIALS_PROFILE_COPY.backToProfile}
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Shield className="h-6 w-6 text-ink" aria-hidden="true" />
            <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
              {CREDENTIALS_PROFILE_COPY.heading}
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted">
            {CREDENTIALS_PROFILE_COPY.subheadingBeforeStrong}
            <strong>{CREDENTIALS_PROFILE_COPY.subheadingStrong}</strong>
            {CREDENTIALS_PROFILE_COPY.subheadingAfterStrong}
          </p>
        </div>
        <CredentialForm
          trigger={<Button variant="primary" size="sm">{CREDENTIALS_PROFILE_COPY.addButton}</Button>}
        />
      </div>

      {pickIds.size > 0 && (
        <section aria-labelledby="picks-heading">
          <h2 id="picks-heading" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
            {CREDENTIALS_PROFILE_COPY.picksHeading(pickIds.size)}
          </h2>
          <div className="space-y-3">
            {credentials
              .filter((c) => pickIds.has(c.id))
              .map((cred) => (
                <CredentialCard
                  key={cred.id}
                  credential={cred}
                  isPick={true}
                  pickCount={pickIds.size}
                />
              ))}
          </div>
        </section>
      )}

      <section aria-labelledby="vault-heading">
        <h2 id="vault-heading" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
          {CREDENTIALS_PROFILE_COPY.allHeading(credentials.length)}
        </h2>
        {credentials.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-border bg-surface px-6 py-10 text-center">
            <p className="text-sm font-medium text-ink">{CREDENTIALS_PROFILE_COPY.emptyTitle}</p>
            <p className="mt-1 text-sm text-muted">{CREDENTIALS_PROFILE_COPY.emptySubtitle}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {credentials.map((cred) => (
              <CredentialCard
                key={cred.id}
                credential={cred}
                isPick={pickIds.has(cred.id)}
                pickCount={pickIds.size}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
