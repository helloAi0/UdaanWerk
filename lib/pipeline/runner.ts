import type { JSONResume } from "@/lib/assembler/types";
import { runJobSignalAnalyst } from "./analyst";
import { runAuditor, type SemanticAuditFn } from "./auditor";
import { getIndustryContext } from "./industry";
import { buildCorrectionInstructions, selectBestDraft, type ScoredDraft } from "./retry";
import {
  TokenUsageSchema,
  type AuditReport,
  type DraftResume,
  type JobSignalOutput,
  type RegionMode,
  type TokenUsage,
} from "./schemas";
import { synthesizeProfile, type SourceInventory } from "./synthesizer";
import { runResumeWriter, type WriterLlmFn } from "./writer";

export type PipelineStage =
  | "analyst"
  | "industry"
  | "synthesizer"
  | "writing"
  | "auditing"
  | "retrying"
  | "complete";

export interface PipelineProgressEvent {
  stage: PipelineStage;
  message: string;
  attempt?: number;
}

export interface RunPipelineOptions {
  jdText: string;
  locale: string;
  regionMode: RegionMode;
  templateId: string;
  tier: "free" | "byok";
  masterProfile: JSONResume;
  inventory: SourceInventory;
  preferredCredentialIds?: string[];
  provider?: "system" | "gemini" | "openai" | "anthropic";
  model?: string;
  analystLlmFn?: (prePass: JobSignalOutput, jdText: string) => Promise<JobSignalOutput>;
  writerLlmFn?: WriterLlmFn;
  semanticAuditFn?: SemanticAuditFn;
  onProgress?: (event: PipelineProgressEvent) => void;
}

export interface PipelineResult {
  jobSignals: JobSignalOutput;
  draft: DraftResume;
  audit: AuditReport;
  tokenUsage: TokenUsage;
  attempts: number;
  retryReason: string | null;
}

export async function runGenerationPipeline(
  options: RunPipelineOptions
): Promise<PipelineResult> {
  const {
    jdText,
    locale,
    regionMode,
    templateId,
    tier,
    masterProfile,
    inventory,
    preferredCredentialIds,
    provider = "system",
    model = "deterministic-v1",
    analystLlmFn,
    writerLlmFn,
    semanticAuditFn,
    onProgress,
  } = options;

  // 1. JobSignalAnalyst
  onProgress?.({ stage: "analyst", message: "Analyzing job description signals…" });
  const jobSignals = await runJobSignalAnalyst(
    jdText,
    locale,
    tier === "byok" ? analystLlmFn : undefined
  );

  // 2. IndustryContext
  onProgress?.({ stage: "industry", message: "Loading industry benchmarks…" });
  const industryCtx = getIndustryContext(jobSignals.roleFamily, regionMode);

  // 3. ProfileSynthesizer
  onProgress?.({ stage: "synthesizer", message: "Synthesizing verified proof of work…" });
  const synthesized = synthesizeProfile(
    masterProfile,
    jobSignals,
    inventory,
    preferredCredentialIds
  );

  // Build validSourceIds set for Auditor provenance resolution
  const validSourceIds = new Set<string>([
    ...(inventory.sourceIdsByKind.github ? [inventory.sourceIdsByKind.github] : []),
    ...(inventory.sourceIdsByKind.linkedin_pdf ? [inventory.sourceIdsByKind.linkedin_pdf] : []),
    ...inventory.credentialIds,
    ...inventory.achievementIds,
    "master:work",
    "master:projects",
  ]);

  const maxWriteCalls = tier === "byok" ? 3 : 1;
  const maxAuditLlmCalls = tier === "byok" ? 2 : 0;

  let writingCalls = 0;
  let auditingCalls = 0;
  let inputTokens = 0;
  let outputTokens = 0;
  let retryReason: string | null = null;
  let corrections = undefined;
  const candidates: ScoredDraft[] = [];

  for (let attempt = 1; attempt <= maxWriteCalls; attempt++) {
    onProgress?.({
      stage: "writing",
      message: attempt === 1 ? "Drafting tailored resume…" : `Rewriting (Retry ${attempt - 1})…`,
      attempt,
    });

    writingCalls += 1;
    const writeRes = await runResumeWriter(
      {
        synthesized,
        jobSignals,
        industryCtx,
        templateId,
        regionMode,
        corrections,
      },
      writerLlmFn
    );
    inputTokens += writeRes.inputTokens;
    outputTokens += writeRes.outputTokens;

    onProgress?.({ stage: "auditing", message: "Auditing ATS score and provenance…", attempt });

    const useSemanticAudit =
      tier === "byok" && Boolean(semanticAuditFn) && auditingCalls < maxAuditLlmCalls;
    if (useSemanticAudit) auditingCalls += 1;

    const auditRes = await runAuditor(
      writeRes.draft,
      jobSignals,
      industryCtx,
      regionMode,
      validSourceIds,
      useSemanticAudit ? semanticAuditFn : undefined
    );
    inputTokens += auditRes.inputTokens;
    outputTokens += auditRes.outputTokens;

    candidates.push({
      draft: auditRes.auditedDraft,
      audit: auditRes.report,
    });

    if (auditRes.report.pass || attempt >= maxWriteCalls) {
      break;
    }

    retryReason =
      auditRes.report.unsupportedClaims.length > 0
        ? "unsupported_claims"
        : auditRes.report.cliches.length > 0
          ? "cliches"
          : "low_ats_score";

    onProgress?.({
      stage: "retrying",
      message: `Retry ${attempt}: addressing ${retryReason.replace("_", " ")}…`,
      attempt,
    });
    corrections = buildCorrectionInstructions(auditRes.report, attempt);
  }

  const best = selectBestDraft(candidates);

  const tokenUsage = TokenUsageSchema.parse({
    provider,
    model,
    inputTokens,
    outputTokens,
    writingCalls,
    auditingCalls,
  });

  onProgress?.({ stage: "complete", message: "Generation complete." });

  return {
    jobSignals,
    draft: best.draft,
    audit: best.audit,
    tokenUsage,
    attempts: writingCalls,
    retryReason,
  };
}
