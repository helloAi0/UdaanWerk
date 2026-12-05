import {
  DraftResumeSchema,
  type BulletProvenance,
  type CorrectionInstructions,
  type DraftResume,
  type IndustryContextOutput,
  type JobSignalOutput,
  type ProfileSynthesizerOutput,
  type RegionMode,
} from "./schemas";

export interface WriterInput {
  synthesized: ProfileSynthesizerOutput;
  jobSignals: JobSignalOutput;
  industryCtx: IndustryContextOutput;
  templateId: string;
  regionMode: RegionMode;
  corrections?: CorrectionInstructions;
}

export type WriterLlmFn = (
  systemPrompt: string,
  userPayload: string
) => Promise<{ draft: DraftResume; inputTokens: number; outputTokens: number }>;

export function buildWriterSystemPrompt(
  industryCtx: IndustryContextOutput,
  regionMode: RegionMode
): string {
  const rules = [
    "You are an expert resume writer. Return valid JSON matching DraftResumeSchema.",
    "HARD RULES:",
    "1. Every bullet MUST follow Action + Context + Measurable Metric.",
    "2. NEVER invent numbers, percentages, employers, or skills not present in the input.",
    "3. Every bullet MUST carry evidence: { sourceId, kind, locator } pointing to an actual input source.",
    `4. NEVER use clichés from this blocklist: ${industryCtx.clicheBlocklist.join(", ")}.`,
    `5. Region mode is "${regionMode}": allowPhoto=${industryCtx.regionRules.allowPhoto}, includeBiodata=${industryCtx.regionRules.includeBiodata}, includeDeclaration=${industryCtx.regionRules.includeDeclaration}, includeAcademicPercentage=${industryCtx.regionRules.includeAcademicPercentage}, dateFormat=${industryCtx.regionRules.dateFormat}.`,
  ];
  return rules.join("\n");
}

function formatDateForRegion(raw: string, regionMode: RegionMode): string {
  if (!raw || raw.toLowerCase() === "present") return raw || "Present";
  if (regionMode === "eu") {
    const m = raw.match(/^(\d{4})-(\d{2})/);
    if (m) return `${m[2]}/${m[1]}`;
  }
  return raw;
}

/**
 * Deterministic baseline resume builder when no LLM override is provided
 * (or as fallback). Every bullet resolves directly to an input source.
 */
export function buildDeterministicDraft(input: WriterInput): DraftResume {
  const { synthesized, jobSignals, industryCtx, regionMode } = input;
  const provenance: BulletProvenance[] = [];
  let bulletCounter = 1;

  const work = synthesized.workHistory.map((w, idx) => {
    const bulletId = `w-${bulletCounter++}`;
    const matchingAch = synthesized.rankedAchievements[idx];
    const evidence = matchingAch
      ? {
          sourceId: matchingAch.id,
          kind: "achievement" as const,
          locator: `achievement:${matchingAch.id}`,
        }
      : {
          sourceId: w.sourceId,
          kind: "linkedin_pdf" as const,
          locator: `work:${idx}`,
        };
    const text = matchingAch ? matchingAch.summary : w.summary;
    provenance.push({
      bulletId,
      section: "work",
      text,
      evidence,
      unresolved: false,
    });
    return {
      company: w.company,
      position: w.position,
      startDate: formatDateForRegion(w.startDate, regionMode),
      endDate: formatDateForRegion(w.endDate, regionMode),
      bullets: [{ bulletId, text, evidence }],
    };
  });

  const projects = synthesized.selectedProjects.map((p) => {
    const bulletId = `p-${bulletCounter++}`;
    const evidence = {
      sourceId: p.sourceId,
      kind: "github" as const,
      locator: `project:${p.name}`,
    };
    const techNote = p.keywords.length > 0 ? ` (${p.keywords.slice(0, 3).join(", ")})` : "";
    const text = `${p.description}${techNote}`;
    provenance.push({
      bulletId,
      section: "projects",
      text,
      evidence,
      unresolved: false,
    });
    return {
      name: p.name,
      url: p.url || undefined,
      keywords: p.keywords,
      bullets: [{ bulletId, text, evidence }],
    };
  });

  const education = synthesized.education.map((e) => ({
    institution: e.institution,
    studyType: e.studyType,
    area: e.area,
    startDate: formatDateForRegion(e.startDate, regionMode),
    endDate: formatDateForRegion(e.endDate, regionMode),
    score: industryCtx.regionRules.includeAcademicPercentage ? e.score : undefined,
  }));

  const certificates = synthesized.selectedCredentials.slice(0, 5).map((c) => ({
    name: c.name,
    issuer: c.issuer,
    date: c.date,
    url: c.url || undefined,
  }));

  const matchedSkills = Object.keys(synthesized.skillMap);
  const skills =
    matchedSkills.length > 0
      ? [{ category: "Matched Skills", items: matchedSkills }]
      : [];

  const regionExtras =
    industryCtx.regionRules.includeDeclaration || industryCtx.regionRules.includeBiodata
      ? {
          declaration: industryCtx.regionRules.includeDeclaration
            ? "I hereby declare that the information furnished above is true to the best of my knowledge."
            : undefined,
          biodata: industryCtx.regionRules.includeBiodata
            ? {
                Location: synthesized.basics.location ?? "India",
                "Work Authorization": "Authorized to work in India",
              }
            : undefined,
        }
      : undefined;

  return DraftResumeSchema.parse({
    basics: {
      name: synthesized.basics.name || "Candidate",
      label: synthesized.basics.label || jobSignals.title,
      email: synthesized.basics.email || "",
      phone: synthesized.basics.phone,
      location: synthesized.basics.location,
      summary:
        synthesized.basics.summary ||
        `${jobSignals.title} with verified experience in ${matchedSkills.slice(0, 4).join(", ") || "software engineering"}.`,
    },
    work,
    projects,
    education,
    certificates,
    skills,
    regionExtras,
    provenance,
  });
}

export async function runResumeWriter(
  input: WriterInput,
  llmFn?: WriterLlmFn
): Promise<{ draft: DraftResume; inputTokens: number; outputTokens: number }> {
  if (!llmFn) {
    return {
      draft: buildDeterministicDraft(input),
      inputTokens: 0,
      outputTokens: 0,
    };
  }

  const systemPrompt = buildWriterSystemPrompt(input.industryCtx, input.regionMode);
  const userPayload = JSON.stringify({
    synthesized: input.synthesized,
    jobSignals: input.jobSignals,
    industryCtx: {
      currentTerminology: input.industryCtx.currentTerminology,
      expectedSignals: input.industryCtx.expectedSignals,
    },
    templateId: input.templateId,
    regionMode: input.regionMode,
    corrections: input.corrections,
  });

  const res = await llmFn(systemPrompt, userPayload);
  return {
    draft: DraftResumeSchema.parse(res.draft),
    inputTokens: res.inputTokens,
    outputTokens: res.outputTokens,
  };
}
