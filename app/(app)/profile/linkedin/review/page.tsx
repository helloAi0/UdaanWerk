import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ReviewForm } from "@/components/profile/linkedin/ReviewForm";
import type { LinkedInDraft } from "@/lib/linkedin/transform";

export const dynamic = "force-dynamic";

export default async function LinkedInReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ upload_id?: string }>;
}) {
  const { upload_id } = await searchParams;
  if (!upload_id) redirect("/profile/linkedin");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: upload } = await supabase
    .from("linkedin_uploads")
    .select("id, parsed_json, parse_state, confidence, expires_at")
    .eq("id", upload_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!upload || upload.parse_state === "confirmed") {
    redirect("/profile/linkedin");
  }

  const draft = (upload.parsed_json as unknown as LinkedInDraft) ?? null;
  const isLowConfidence = upload.parse_state === "low_confidence" || upload.parse_state === "failed";
  const expiresAt = upload.expires_at;

  return (
    <div className="space-y-6">
      <Link href="/profile/linkedin" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to LinkedIn
      </Link>

      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          Review your LinkedIn import
        </h1>
        <p className="mt-1 text-sm text-muted">
          Edit any fields before confirming. Nothing is saved to your profile until you click Confirm.
        </p>
        {expiresAt && (
          <p className="mt-1 text-xs text-muted">
            PDF stored until {new Date(expiresAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}, then auto-deleted.
          </p>
        )}
      </div>

      {isLowConfidence && (
        <div
          role="alert"
          className="rounded-[12px] border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          <strong>Low parse confidence ({Math.round((upload.confidence ?? 0) * 100)}%).</strong>{" "}
          We had trouble reading this PDF. Please verify and correct all fields before confirming.
        </div>
      )}

      <ReviewForm uploadId={upload_id} draft={draft} />
    </div>
  );
}
