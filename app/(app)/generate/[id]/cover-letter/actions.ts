"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { assembleMasterProfile } from "@/lib/assembler";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import { getIndustryContext } from "@/lib/pipeline/industry";
import { synthesizeProfile } from "@/lib/pipeline/synthesizer";
import { DraftResumeSchema, type RegionMode } from "@/lib/pipeline/schemas";
import {
  auditCoverLetter,
  buildCoverLetterDraft,
  CoverLetterDraftSchema,
  type CoverLetterDraft,
} from "@/lib/pipeline/cover-letter";
import type { Json } from "@/lib/supabase/database.types";

async function loadUserSourceIds(userId: string) {
  const supabase = await createClient();
  const [sourcesRes, credsRes, achsRes] = await Promise.all([
    supabase.from("sources").select("id, kind").eq("user_id", userId),
    supabase
      .from("credentials")
      .select("id")
      .eq("user_id", userId)
      .in("verification_status", ["self_attested", "verified"]),
    supabase.from("achievements").select("id").eq("user_id", userId),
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
  return { inventory, validSourceIds };
}

export async function regenerateCoverLetter(input: {
  generationId: string;
  company: string;
}): Promise<{ success: boolean; draft?: CoverLetterDraft; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const company = input.company.trim() || "Hiring Company";
  const [genRes, profileRes, masterProfile, { inventory, validSourceIds }] =
    await Promise.all([
      supabase
        .from("generations")
        .select("id, draft, job_id, jobs(jd_text, title)")
        .eq("id", input.generationId)
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase.from("profiles").select("region_mode").eq("id", user.id).maybeSingle(),
      assembleMasterProfile(user.id),
      loadUserSourceIds(user.id),
    ]);

  if (!genRes.data?.draft) {
    return { success: false, error: "Generation not found." };
  }

  const parsedResume = DraftResumeSchema.safeParse(genRes.data.draft);
  if (!parsedResume.success) {
    return { success: false, error: "Invalid resume draft." };
  }

  const regionMode: RegionMode =
    (profileRes.data?.region_mode as RegionMode | null) ?? "us_uk";
  const jobRecord = genRes.data.jobs as { jd_text?: string } | null;
  const jobSignals = deterministicJobPrePass(
    jobRecord?.jd_text ?? `${parsedResume.data.basics.label} role`
  );
  const industryCtx = getIndustryContext(jobSignals.roleFamily, regionMode);
  const synthesized = synthesizeProfile(masterProfile, jobSignals, inventory);

  const draft = buildCoverLetterDraft({
    synthesized,
    jobSignals,
    industryCtx,
    resumeDraft: parsedResume.data,
    company,
    validSourceIds,
  });

  const unresolvedCount = draft.paragraphs.filter((p) => p.unresolved).length;

  await supabase.from("cover_letters").upsert({
    user_id: user.id,
    generation_id: input.generationId,
    company,
    role: draft.role,
    draft: draft as unknown as Json,
    unresolved_count: unresolvedCount,
    updated_at: new Date().toISOString(),
  });

  revalidatePath(`/generate/${input.generationId}/cover-letter`);
  return { success: true, draft };
}

const SaveEditsSchema = z.object({
  generationId: z.string().uuid(),
  coverLetterId: z.string().uuid().optional(),
  draft: CoverLetterDraftSchema,
});

export async function saveCoverLetterEdits(input: {
  generationId: string;
  coverLetterId?: string;
  draft: CoverLetterDraft;
}): Promise<{ success: boolean; draft?: CoverLetterDraft; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsed = SaveEditsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Invalid cover letter edits." };
  }

  const { validSourceIds } = await loadUserSourceIds(user.id);
  const industryCtx = getIndustryContext("backend_engineering", "us_uk");
  const audited = auditCoverLetter(parsed.data.draft, industryCtx, validSourceIds);
  const unresolvedCount = audited.paragraphs.filter((p) => p.unresolved).length;

  if (parsed.data.coverLetterId) {
    await supabase
      .from("cover_letters")
      .update({
        company: audited.company,
        draft: audited as unknown as Json,
        unresolved_count: unresolvedCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.coverLetterId)
      .eq("user_id", user.id);
  } else {
    await supabase.from("cover_letters").insert({
      user_id: user.id,
      generation_id: parsed.data.generationId,
      company: audited.company,
      role: audited.role,
      draft: audited as unknown as Json,
      unresolved_count: unresolvedCount,
    });
  }

  revalidatePath(`/generate/${parsed.data.generationId}/cover-letter`);
  return { success: true, draft: audited };
}
