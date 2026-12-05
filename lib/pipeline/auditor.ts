import {
  AuditReportSchema,
  type AuditReport,
  type DraftResume,
  type IndustryContextOutput,
  type JobSignalOutput,
  type RegionMode,
} from "./schemas";

export type SemanticAuditFn = (
  draft: DraftResume,
  jobSignals: JobSignalOutput
) => Promise<{
  unsupportedClaims: Array<{ bulletId: string; reason: string }>;
  inputTokens: number;
  outputTokens: number;
}>;

/**
 * Resolves every bullet's evidence.sourceId against validSourceIds,
 * computes deterministic ATS sub-scores (sections, keywords, formatting, readability),
 * and optionally runs semantic LLM unsupported-claim detection (BYOK only).
 */
export async function runAuditor(
  draft: DraftResume,
  jobSignals: JobSignalOutput,
  industryCtx: IndustryContextOutput,
  regionMode: RegionMode,
  validSourceIds: Set<string>,
  semanticAuditFn?: SemanticAuditFn
): Promise<{
  report: AuditReport;
  auditedDraft: DraftResume;
  inputTokens: number;
  outputTokens: number;
}> {
  const unsupportedClaims: Array<{ bulletId: string; reason: string }> = [];
  const cliches: string[] = [];

  // 1. Collect all bullets from work + projects
  const allBullets = [
    ...draft.work.flatMap((w) => w.bullets.map((b) => ({ ...b, section: "work" as const }))),
    ...draft.projects.flatMap((p) => p.bullets.map((b) => ({ ...b, section: "projects" as const }))),
  ];

  // 2. Verify evidence provenance against actual user sources
  const unresolvedSet = new Set<string>();
  for (const b of allBullets) {
    if (!b.evidence?.sourceId || !validSourceIds.has(b.evidence.sourceId)) {
      unresolvedSet.add(b.bulletId);
      unsupportedClaims.push({
        bulletId: b.bulletId,
        reason: `Unresolvable evidence sourceId "${b.evidence?.sourceId ?? "missing"}".`,
      });
    }
  }

  // Also check provenance array entries
  for (const p of draft.provenance) {
    if (!validSourceIds.has(p.evidence.sourceId) && !unresolvedSet.has(p.bulletId)) {
      unresolvedSet.add(p.bulletId);
      unsupportedClaims.push({
        bulletId: p.bulletId,
        reason: `Unresolvable provenance sourceId "${p.evidence.sourceId}".`,
      });
    }
  }

  // 3. Deterministic cliché detection
  const fullText = [
    draft.basics.summary,
    ...allBullets.map((b) => b.text),
  ]
    .join(" ")
    .toLowerCase();

  for (const term of industryCtx.clicheBlocklist) {
    if (fullText.includes(term.toLowerCase())) {
      cliches.push(term);
    }
  }

  // 4. Deterministic keyword coverage
  const corpus = [
    draft.basics.label,
    draft.basics.summary,
    ...allBullets.map((b) => b.text),
    ...draft.skills.flatMap((s) => s.items),
    ...draft.projects.flatMap((p) => p.keywords),
  ]
    .join(" ")
    .toLowerCase();

  const missingKeywords: string[] = [];
  const extractedSkills: string[] = [];
  for (const kw of jobSignals.keywords) {
    if (corpus.includes(kw.toLowerCase())) {
      extractedSkills.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const keywordRatio =
    jobSignals.keywords.length === 0
      ? 1
      : extractedSkills.length / jobSignals.keywords.length;
  const keywordsScore = Math.round(keywordRatio * 35);

  // 5. Deterministic sections score (0-25)
  const sectionsDetected: string[] = [];
  if (draft.basics.name) sectionsDetected.push("basics");
  if (draft.work.length > 0) sectionsDetected.push("work");
  if (draft.projects.length > 0) sectionsDetected.push("projects");
  if (draft.education.length > 0) sectionsDetected.push("education");
  if (draft.skills.length > 0) sectionsDetected.push("skills");
  if (draft.certificates.length > 0) sectionsDetected.push("certificates");
  if (draft.regionExtras?.declaration) sectionsDetected.push("declaration");

  const coreSectionsCount = ["basics", "work", "education", "skills"].filter((s) =>
    sectionsDetected.includes(s)
  ).length;
  const sectionsScore = Math.min(25, Math.round((coreSectionsCount / 4) * 20) + (draft.projects.length > 0 ? 5 : 0));

  // 6. Deterministic formatting & region rules score (0-20)
  const warnings: string[] = [];
  let formattingScore = 20;
  if (regionMode === "us_uk" && (draft.regionExtras?.biodata || draft.regionExtras?.declaration)) {
    formattingScore -= 10;
    warnings.push("us_uk mode must not include biodata or declaration.");
  }
  if (regionMode === "india_corporate" && !draft.regionExtras?.declaration) {
    formattingScore -= 5;
    warnings.push("india_corporate mode expects a declaration block.");
  }
  if (draft.certificates.length > 5) {
    formattingScore -= 5;
    warnings.push("More than 5 certificates included.");
  }
  formattingScore = Math.max(0, formattingScore);

  // 7. Deterministic readability score (0-20)
  let readabilityScore = 20;
  const longBullets = allBullets.filter((b) => b.text.length > 220).length;
  readabilityScore -= Math.min(10, longBullets * 3);
  readabilityScore -= Math.min(10, cliches.length * 4);
  readabilityScore = Math.max(0, readabilityScore);

  // 8. Optional semantic audit (BYOK only)
  let inputTokens = 0;
  let outputTokens = 0;
  if (semanticAuditFn) {
    const semantic = await semanticAuditFn(draft, jobSignals);
    inputTokens = semantic.inputTokens;
    outputTokens = semantic.outputTokens;
    for (const claim of semantic.unsupportedClaims) {
      if (!unresolvedSet.has(claim.bulletId)) {
        unresolvedSet.add(claim.bulletId);
        unsupportedClaims.push(claim);
      }
    }
  }

  const penalty = Math.min(30, unsupportedClaims.length * 15);
  const atsScore = Math.max(
    0,
    Math.min(100, sectionsScore + keywordsScore + formattingScore + readabilityScore - penalty)
  );

  const auditedProvenance = draft.provenance.map((p) => ({
    ...p,
    unresolved: unresolvedSet.has(p.bulletId),
  }));

  const pass =
    unsupportedClaims.length === 0 &&
    cliches.length === 0 &&
    atsScore >= 70;

  const report = AuditReportSchema.parse({
    atsScore,
    breakdown: {
      sections: sectionsScore,
      keywords: keywordsScore,
      formatting: formattingScore,
      readability: readabilityScore,
    },
    unsupportedClaims,
    cliches,
    missingKeywords,
    extractedParserPreview: {
      sectionsDetected,
      extractedSkills,
      warnings,
    },
    pass,
  });

  return {
    report,
    auditedDraft: {
      ...draft,
      provenance: auditedProvenance,
    },
    inputTokens,
    outputTokens,
  };
}
