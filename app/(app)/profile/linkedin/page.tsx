import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ProvenanceChip } from "../_components/ProvenanceChip";
import { UploadDropzone } from "@/components/profile/linkedin/UploadDropzone";

export const dynamic = "force-dynamic";

export default async function LinkedInPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: source } = await supabase
    .from("sources")
    .select("id, label, verified_at")
    .eq("user_id", user.id)
    .eq("kind", "linkedin_pdf")
    .maybeSingle();

  const { data: pendingUpload } = await supabase
    .from("linkedin_uploads")
    .select("id, parse_state, confidence")
    .eq("user_id", user.id)
    .in("parse_state", ["parsed", "low_confidence", "pending"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Profile
        </Link>
      </div>

      <div>
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-6 w-6 text-ink" aria-hidden="true" />
          <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">LinkedIn History</h1>
          {source && (
            <ProvenanceChip kind="linkedin_pdf" label={source.label} verifiedAt={source.verified_at} />
          )}
        </div>
        <p className="mt-1 text-sm text-muted">
          Upload your LinkedIn PDF export. We extract experience, education, and certifications for your review — nothing is saved until you confirm.
        </p>
        <p className="mt-1 text-xs text-muted">
          Uploaded PDFs are stored securely and automatically deleted after 30 days.
        </p>
      </div>

      {pendingUpload ? (
        <div className="rounded-[12px] border border-brand/30 bg-brand/5 px-5 py-4">
          <p className="text-sm font-medium text-ink">
            A parsed upload is waiting for your review.
          </p>
          <p className="mt-1 text-xs text-muted">
            Confidence: {Math.round((pendingUpload.confidence ?? 0) * 100)}%
          </p>
          <Link
            href={`/profile/linkedin/review?upload_id=${pendingUpload.id}`}
            className="mt-3 inline-flex items-center text-sm font-semibold text-brand hover:underline"
          >
            Review and confirm →
          </Link>
        </div>
      ) : (
        <UploadDropzone alreadyConnected={!!source} />
      )}
    </div>
  );
}
