import {
  CorrectionInstructionsSchema,
  type AuditReport,
  type CorrectionInstructions,
  type DraftResume,
} from "./schemas";

export function buildCorrectionInstructions(
  audit: AuditReport,
  attempt: number
): CorrectionInstructions {
  return CorrectionInstructionsSchema.parse({
    attempt,
    removeOrFixBullets: audit.unsupportedClaims.map((c) => ({
      bulletId: c.bulletId,
      instruction: `Replace or remove unsupported claim: ${c.reason}`,
    })),
    injectKeywords: audit.missingKeywords.slice(0, 6),
    replaceCliches: audit.cliches,
    formattingFixes: audit.extractedParserPreview.warnings,
  });
}

export interface ScoredDraft {
  draft: DraftResume;
  audit: AuditReport;
}

export function selectBestDraft(candidates: ScoredDraft[]): ScoredDraft {
  if (candidates.length === 0) {
    throw new Error("No draft candidates to select from.");
  }
  return candidates.reduce((best, curr) => {
    // Prefer zero unresolved claims, then highest ATS score
    const bestUnresolved = best.audit.unsupportedClaims.length;
    const currUnresolved = curr.audit.unsupportedClaims.length;
    if (currUnresolved < bestUnresolved) return curr;
    if (currUnresolved === bestUnresolved && curr.audit.atsScore > best.audit.atsScore) {
      return curr;
    }
    return best;
  });
}
