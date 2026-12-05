import Link from "next/link";
import { ArrowLeft, CheckCircle2, Github } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/Button";
import { ConnectGithub } from "@/components/profile/github/ConnectGithub";
import { RepoCard } from "@/components/profile/github/RepoCard";
import { ProvenanceChip } from "../_components/ProvenanceChip";
import { syncGithubData } from "./actions";
import { GITHUB_PROFILE_COPY } from "@/lib/copy/profile";
import type { GithubSourcePayload } from "@/lib/github/transform";

export const dynamic = "force-dynamic";

export default async function GithubProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ synced?: string; error?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: source } = await supabase
    .from("sources")
    .select("id, payload, label, verified_at, created_at")
    .eq("user_id", user.id)
    .eq("kind", "github")
    .maybeSingle();

  const payload = source?.payload as GithubSourcePayload | null;
  const drafts = payload?.project_drafts ?? [];
  const unconfirmed = drafts.filter((d) => !d.confirmed);
  const confirmed = drafts.filter((d) => d.confirmed);

  const userId = user.id;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {GITHUB_PROFILE_COPY.backToProfile}
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Github className="h-6 w-6 text-ink" aria-hidden="true" />
            <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
              {GITHUB_PROFILE_COPY.heading}
            </h1>
            {source && (
              <ProvenanceChip kind="github" label={source.label} verifiedAt={source.verified_at} />
            )}
          </div>
          <p className="mt-1 text-sm text-muted">
            {GITHUB_PROFILE_COPY.subheading}
          </p>
        </div>
        {source && (
          <form action={async () => { "use server"; await syncGithubData(userId); }}>
            <Button type="submit" variant="outline" size="sm">
              {GITHUB_PROFILE_COPY.resyncButton}
            </Button>
          </form>
        )}
      </div>

      {params.error && (
        <div role="alert" className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {GITHUB_PROFILE_COPY.errorBanner}
        </div>
      )}

      {params.synced && (
        <div role="status" className="flex items-center gap-2 rounded-[12px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {GITHUB_PROFILE_COPY.syncedBanner}
        </div>
      )}

      {!source ? (
        <ConnectGithub />
      ) : (
        <div className="space-y-8">
          {unconfirmed.length > 0 && (
            <section aria-labelledby="unconfirmed-heading">
              <h2 id="unconfirmed-heading" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
                {GITHUB_PROFILE_COPY.reviewDraftsHeading(unconfirmed.length)}
              </h2>
              <div className="space-y-3">
                {unconfirmed.map((draft) => (
                  <RepoCard
                    key={draft.source_repo_id}
                    sourceId={source.id}
                    draft={draft}
                    confirmed={false}
                  />
                ))}
              </div>
            </section>
          )}

          {confirmed.length > 0 && (
            <section aria-labelledby="confirmed-heading">
              <h2 id="confirmed-heading" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
                {GITHUB_PROFILE_COPY.confirmedProjectsHeading(confirmed.length)}
              </h2>
              <div className="space-y-3">
                {confirmed.map((draft) => (
                  <RepoCard
                    key={draft.source_repo_id}
                    sourceId={source.id}
                    draft={draft}
                    confirmed={true}
                  />
                ))}
              </div>
            </section>
          )}

          {unconfirmed.length === 0 && confirmed.length === 0 && (
            <p className="text-sm text-muted">{GITHUB_PROFILE_COPY.emptyRepos}</p>
          )}
        </div>
      )}
    </div>
  );
}
