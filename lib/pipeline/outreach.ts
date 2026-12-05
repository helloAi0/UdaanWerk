import { z } from "zod";
import {
  EvidenceRefSchema,
  type DraftResume,
  type IndustryContextOutput,
  type JobSignalOutput,
} from "./schemas";

export const OutreachModeSchema = z.enum([
  "linkedin_dm",
  "cold_email",
  "referral_request",
]);

export const OutreachToneSchema = z.enum(["warm", "direct", "formal"]);

export const OutreachOutputSchema = z.object({
  mode: OutreachModeSchema,
  subject: z.string().optional(),
  body: z.string().min(10),
  tone: OutreachToneSchema,
  evidenceRefs: z.array(EvidenceRefSchema).min(1),
  clichesFound: z.array(z.string()),
  unresolved: z.boolean(),
});

export type OutreachMode = z.infer<typeof OutreachModeSchema>;
export type OutreachTone = z.infer<typeof OutreachToneSchema>;
export type OutreachOutput = z.infer<typeof OutreachOutputSchema>;

function trimToWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text.trim();
  return `${words.slice(0, maxWords - 1).join(" ")}…`;
}

export function generateOutreach(input: {
  draft: DraftResume;
  jobSignals: JobSignalOutput;
  industryCtx: IndustryContextOutput;
  target: {
    hiringManagerName?: string;
    company: string;
    role: string;
    mode: OutreachMode;
    tone?: OutreachTone;
  };
  validSourceIds: Set<string>;
}): OutreachOutput {
  const { draft, jobSignals, industryCtx, target, validSourceIds } = input;
  const tone: OutreachTone =
    target.tone ??
    (target.mode === "cold_email"
      ? "formal"
      : target.mode === "referral_request"
        ? "warm"
        : "direct");

  const managerName = target.hiringManagerName?.trim() || "";
  // Never fabricate a hiring manager name: address the role/team when blank
  const greeting = managerName
    ? `Hi ${managerName},`
    : `Hi ${target.company} ${target.role} team,`;

  const topEvidenceBullets = draft.provenance.slice(0, 2);
  const evidenceRefs =
    topEvidenceBullets.length > 0
      ? topEvidenceBullets.map((b) => b.evidence)
      : [
          {
            sourceId: "master:work",
            kind: "linkedin_pdf" as const,
            locator: "work:0",
          },
        ];

  const proofSummary =
    topEvidenceBullets.map((b) => b.text).join(" ") ||
    `experience in ${jobSignals.mustHaveSkills.slice(0, 3).join(", ")}`;

  let subject: string | undefined;
  let body: string;

  if (target.mode === "linkedin_dm") {
    const dm = `${greeting} I applied for ${target.role} at ${target.company}. Highlight: ${proofSummary} Open to a quick chat?`;
    body = dm.length <= 300 ? dm : `${dm.slice(0, 297)}...`;
  } else if (target.mode === "referral_request") {
    const ref = `${greeting}\n\nI'm exploring the ${target.role} opening at ${target.company}. Two verified highlights from my work: ${proofSummary}\n\nIf it looks relevant, would you be open to referring me or sharing a quick pointer? Thank you!\n— ${draft.basics.name}`;
    body = trimToWords(ref, 90);
  } else {
    subject = `${target.role} @ ${target.company} — ${draft.basics.name}`;
    const email = `${greeting}\n\nI'm reaching out regarding the ${target.role} role at ${target.company}. Two verified highlights from my background:\n• ${
      topEvidenceBullets[0]?.text ?? proofSummary
    }${topEvidenceBullets[1] ? `\n• ${topEvidenceBullets[1].text}` : ""}\n\nHappy to share my tailored resume or hop on a brief 15-minute call.\n\nBest,\n${draft.basics.name}`;
    body = trimToWords(email, 120);
  }

  const lowerBody = body.toLowerCase();
  const clichesFound = industryCtx.clicheBlocklist.filter((c) =>
    lowerBody.includes(c.toLowerCase())
  );
  const unresolved =
    clichesFound.length > 0 ||
    evidenceRefs.some((e) => !e.sourceId || !validSourceIds.has(e.sourceId));

  return OutreachOutputSchema.parse({
    mode: target.mode,
    subject,
    body,
    tone,
    evidenceRefs,
    clichesFound,
    unresolved,
  });
}
