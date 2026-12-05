import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { assembleMasterProfile } from "@/lib/assembler";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import { getIndustryContext } from "@/lib/pipeline/industry";
import { synthesizeProfile } from "@/lib/pipeline/synthesizer";
import {
  buildCoverLetterDraft,
  CoverLetterDraftSchema,
} from "@/lib/pipeline/cover-letter";
import { DraftResumeSchema, type RegionMode } from "@/lib/pipeline/schemas";
import { CoverLetterEditor } from "@/components/generate/CoverLetterEditor";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";
import type { Json } from "@/lib/supabase/database.types";

export const dynamic = "force-dynamic";

export default async function CoverLetterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const [genRes, existingClRes, profileRes] = await Promise.all([
    supabase
      .from("generations")
      .select("id, draft, jobs(jd_text, company, title)")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("cover_letters")
      .select("id, draft")
      .eq("generation_id", id)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("profiles").select("region_mode").eq("id", user.id).maybeSingle(),
  ]);

  if (!genRes.data?.draft) redirect("/generate");
  const parsedResume = DraftResumeSchema.safeParse(genRes.data.draft);
  if (!parsedResume.success) redirect("/generate");

  const regionMode: RegionMode =
    (profileRes.data?.region_mode as RegionMode | null) ?? "us_uk";

  let initialDraft = existingClRes.data?.draft
    ? CoverLetterDraftSchema.safeParse(existingClRes.data.draft).data
    : undefined;
  let coverLetterId = existingClRes.data?.id;

  if (!initialDraft) {
    const [masterProfile, sourcesRes, credsRes, achsRes] = await Promise.all([
      assembleMasterProfile(user.id),
      supabase.from("sources").select("id, kind").eq("user_id", user.id),
      supabase
        .from("credentials")
        .select("id")
        .eq("user_id", user.id)
        .in("verification_status", ["self_attested", "verified"]),
      supabase.from("achievements").select("id").eq("user_id", user.id),
    ]);

    const sources = sourcesRes.data ?? [];
    const inventory = {
      sourceIdsByKind: {
        github: sources.find((s) => s.kind === "github")?.id,
        linkedin_pdf: sources.find((s) => s.kind === "linkedin_pdf")?.id,
      },
      credentialIds: (credsRes.data ?? []).map((c) => c.id),
      achievementIds: (achsRes.data ?? []).map((a) => a.id),
    };
    const validSourceIds = new Set<string>([
      ...(inventory.sourceIdsByKind.github ? [inventory.sourceIdsByKind.github] : []),
      ...(inventory.sourceIdsByKind.linkedin_pdf
        ? [inventory.sourceIdsByKind.linkedin_pdf]
        : []),
      ...inventory.credentialIds,
      ...inventory.achievementIds,
      "master:work",
      "master:projects",
    ]);

    const jobInfo = genRes.data.jobs as { jd_text?: string; company?: string } | null;
    const company = jobInfo?.company ?? "Hiring Company";
    const jobSignals = deterministicJobPrePass(
      jobInfo?.jd_text ?? `${parsedResume.data.basics.label} role`
    );
    const industryCtx = getIndustryContext(jobSignals.roleFamily, regionMode);
    const synthesized = synthesizeProfile(masterProfile, jobSignals, inventory);

    initialDraft = buildCoverLetterDraft({
      synthesized,
      jobSignals,
      industryCtx,
      resumeDraft: parsedResume.data,
      company,
      validSourceIds,
    });

    const { data: inserted } = await supabase
      .from("cover_letters")
      .insert({
        user_id: user.id,
        generation_id: id,
        company,
        role: initialDraft.role,
        draft: initialDraft as unknown as Json,
        unresolved_count: initialDraft.paragraphs.filter((p) => p.unresolved).length,
      })
      .select("id")
      .single();

    coverLetterId = inserted?.id;
  }

  return (
    <div className="space-y-6">
      <Link
        href="/generate"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {MILESTONE6_COPY.coverLetter.backLabel}
      </Link>

      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          {MILESTONE6_COPY.coverLetter.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE6_COPY.coverLetter.subheading}
        </p>
      </div>

      <CoverLetterEditor
        generationId={id}
        coverLetterId={coverLetterId}
        initialDraft={initialDraft}
        regionMode={regionMode}
      />
    </div>
  );
}
