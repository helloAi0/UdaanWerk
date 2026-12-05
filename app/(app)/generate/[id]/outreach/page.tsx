import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import { getIndustryContext } from "@/lib/pipeline/industry";
import { DraftResumeSchema, type RegionMode } from "@/lib/pipeline/schemas";
import { OutreachStudio } from "@/components/generate/OutreachStudio";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";

export const dynamic = "force-dynamic";

export default async function OutreachPage({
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

  const [genRes, profileRes, sourcesRes, credsRes, achsRes] = await Promise.all([
    supabase
      .from("generations")
      .select("id, draft, jobs(jd_text)")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase.from("profiles").select("region_mode").eq("id", user.id).maybeSingle(),
    supabase.from("sources").select("id").eq("user_id", user.id),
    supabase.from("credentials").select("id").eq("user_id", user.id),
    supabase.from("achievements").select("id").eq("user_id", user.id),
  ]);

  if (!genRes.data?.draft) redirect("/generate");
  const parsedResume = DraftResumeSchema.safeParse(genRes.data.draft);
  if (!parsedResume.success) redirect("/generate");

  const regionMode: RegionMode =
    (profileRes.data?.region_mode as RegionMode | null) ?? "us_uk";
  const jobInfo = genRes.data.jobs as { jd_text?: string } | null;
  const jobSignals = deterministicJobPrePass(
    jobInfo?.jd_text ?? `${parsedResume.data.basics.label} role`
  );
  const industryCtx = getIndustryContext(jobSignals.roleFamily, regionMode);

  const validSourceIds = [
    ...(sourcesRes.data ?? []).map((s) => s.id),
    ...(credsRes.data ?? []).map((c) => c.id),
    ...(achsRes.data ?? []).map((a) => a.id),
    "master:work",
    "master:projects",
  ];

  return (
    <div className="space-y-6">
      <Link
        href="/generate"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {MILESTONE6_COPY.outreach.backLabel}
      </Link>

      <div>
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">
          {MILESTONE6_COPY.outreach.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE6_COPY.outreach.subheading}
        </p>
      </div>

      <OutreachStudio
        draft={parsedResume.data}
        jobSignals={jobSignals}
        industryCtx={industryCtx}
        validSourceIds={validSourceIds}
      />
    </div>
  );
}
