import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { z } from "zod";
import {
  EvidenceRefSchema,
  type DraftResume,
  type EvidenceRef,
  type IndustryContextOutput,
  type JobSignalOutput,
  type ProfileSynthesizerOutput,
  type RegionMode,
} from "./schemas";

export const CoverLetterParagraphSchema = z.object({
  paragraphId: z.string(),
  text: z.string().min(10),
  evidence: z.array(EvidenceRefSchema).min(1),
  unresolved: z.boolean().default(false),
});

export const CoverLetterDraftSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  salutation: z.string().min(1),
  paragraphs: z.array(CoverLetterParagraphSchema).min(3).max(4),
  signOff: z.string().min(1),
  candidateName: z.string().min(1),
  candidateEmail: z.string(),
  clichesFound: z.array(z.string()).default([]),
  wordCount: z.number().int().nonnegative(),
});

export type CoverLetterDraft = z.infer<typeof CoverLetterDraftSchema>;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function auditCoverLetter(
  draft: CoverLetterDraft,
  industryCtx: IndustryContextOutput,
  validSourceIds: Set<string>
): CoverLetterDraft {
  const fullText = draft.paragraphs.map((p) => p.text).join(" ").toLowerCase();
  const clichesFound = industryCtx.clicheBlocklist.filter((term) =>
    fullText.includes(term.toLowerCase())
  );

  const auditedParagraphs = draft.paragraphs.map((p) => {
    const hasInvalid = p.evidence.some(
      (ev) => !ev.sourceId || !validSourceIds.has(ev.sourceId)
    );
    return {
      ...p,
      unresolved: hasInvalid,
    };
  });

  const wordCount = countWords(
    [draft.salutation, ...auditedParagraphs.map((p) => p.text), draft.signOff].join(" ")
  );

  return CoverLetterDraftSchema.parse({
    ...draft,
    paragraphs: auditedParagraphs,
    clichesFound,
    wordCount,
  });
}

export function hasUnresolvedCoverLetter(draft: CoverLetterDraft): boolean {
  return draft.paragraphs.some((p) => p.unresolved) || draft.clichesFound.length > 0;
}

/**
 * Generates a 3-4 paragraph (150-220 word) cover letter citing up to 2 projects
 * from the candidate's profile and attaching per-paragraph evidence.
 */
export function buildCoverLetterDraft(input: {
  synthesized: ProfileSynthesizerOutput;
  jobSignals: JobSignalOutput;
  industryCtx: IndustryContextOutput;
  resumeDraft: DraftResume;
  company: string;
  validSourceIds: Set<string>;
}): CoverLetterDraft {
  const { synthesized, jobSignals, industryCtx, resumeDraft, company, validSourceIds } = input;
  const projectOne = synthesized.selectedProjects[0];
  const projectTwo = synthesized.selectedProjects[1];
  const topWork = resumeDraft.work[0];
  const topAchievement = synthesized.rankedAchievements[0];
  const matchedSkills = jobSignals.mustHaveSkills.slice(0, 4).join(", ") || "production engineering";

  const p1Evidence = topWork?.bullets[0]?.evidence ?? {
    sourceId: "master:work",
    kind: "linkedin_pdf" as const,
    locator: "work:0",
  };
  const p2Evidence: EvidenceRef[] = [
    ...(projectOne
      ? [{ sourceId: projectOne.sourceId, kind: "github" as const, locator: `project:${projectOne.name}` }]
      : []),
    ...(projectTwo
      ? [{ sourceId: projectTwo.sourceId, kind: "github" as const, locator: `project:${projectTwo.name}` }]
      : []),
  ];
  if (p2Evidence.length === 0) {
    p2Evidence.push(p1Evidence);
  }

  const p3Evidence = topAchievement
    ? [{ sourceId: topAchievement.id, kind: "achievement" as const, locator: `achievement:${topAchievement.id}` }]
    : [p1Evidence];

  const p1Text = `I am writing to apply for the ${jobSignals.title} role at ${company}. In my recent work${
    topWork ? ` as ${topWork.position} at ${topWork.company}` : ""
  }, I focused on ${matchedSkills} to deliver reliable, measurable outcomes for engineering teams and end users.`;

  const projectSentence =
    projectOne && projectTwo
      ? `My hands-on proof of work includes ${projectOne.name} (${projectOne.description}) and ${projectTwo.name} (${projectTwo.description}), both directly aligned with ${company}'s stack.`
      : projectOne
        ? `My hands-on proof of work includes ${projectOne.name} (${projectOne.description}), directly aligned with ${company}'s technical priorities.`
        : `My recent engineering projects demonstrate hands-on delivery across ${matchedSkills} aligned with ${company}'s roadmap.`;

  const p2Text = `${projectSentence}${
    topAchievement ? ` Most notably, I ${topAchievement.summary.charAt(0).toLowerCase()}${topAchievement.summary.slice(1)}` : ""
  }`;

  const p3Text = `I would welcome the opportunity to discuss how my verified experience in ${matchedSkills} can support ${company}'s upcoming goals. Thank you for your time and consideration—I look forward to speaking with your team.`;

  const rawDraft: CoverLetterDraft = {
    company,
    role: jobSignals.title,
    salutation: `Dear ${company} Hiring Team,`,
    paragraphs: [
      { paragraphId: "cl-1", text: p1Text, evidence: [p1Evidence], unresolved: false },
      { paragraphId: "cl-2", text: p2Text, evidence: p2Evidence, unresolved: false },
      { paragraphId: "cl-3", text: p3Text, evidence: p3Evidence, unresolved: false },
    ],
    signOff: "Sincerely,",
    candidateName: resumeDraft.basics.name,
    candidateEmail: resumeDraft.basics.email,
    clichesFound: [],
    wordCount: 0,
  };

  return auditCoverLetter(rawDraft, industryCtx, validSourceIds);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderCoverLetterHtml(
  draft: CoverLetterDraft,
  regionMode: RegionMode = "us_uk"
): string {
  const pageFormat = regionMode === "eu" || regionMode.startsWith("india") ? "A4" : "Letter";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(draft.candidateName)} — Cover Letter (${escapeHtml(draft.company)})</title>
  <style>
    @page { size: ${pageFormat}; margin: 0.75in; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0B1020; font-size: 11pt; line-height: 1.55; margin: 0; }
    header { border-bottom: 1.5px solid #2B2D6E; padding-bottom: 10px; margin-bottom: 24px; }
    h1 { font-size: 18pt; margin: 0 0 2px; color: #0B1020; }
    .meta { font-size: 9.5pt; color: #5A6178; margin: 0; }
    p { margin: 0 0 14px; }
    .signoff { margin-top: 22px; }
    .disclosure { margin-top: 28px; font-size: 8pt; color: #5A6178; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(draft.candidateName)}</h1>
    <p class="meta">${escapeHtml(draft.role)}${draft.candidateEmail ? ` · ${escapeHtml(draft.candidateEmail)}` : ""}</p>
  </header>
  <p>${escapeHtml(draft.salutation)}</p>
  ${draft.paragraphs.map((p) => `<p>${escapeHtml(p.text)}</p>`).join("\n  ")}
  <p class="signoff">${escapeHtml(draft.signOff)}<br /><strong>${escapeHtml(draft.candidateName)}</strong></p>
  <p class="disclosure">Generated with AI assistance; facts verified by the candidate.</p>
</body>
</html>`;
}

export async function renderCoverLetterPdf(
  draft: CoverLetterDraft,
  regionMode: RegionMode = "us_uk"
): Promise<Buffer> {
  if (hasUnresolvedCoverLetter(draft)) {
    throw new Error("Export blocked: cover letter has unresolved provenance or clichés.");
  }
  const html = renderCoverLetterHtml(draft, regionMode);
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({
      format: regionMode === "eu" || regionMode.startsWith("india") ? "A4" : "Letter",
      printBackground: true,
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

export async function renderCoverLetterDocx(draft: CoverLetterDraft): Promise<Buffer> {
  if (hasUnresolvedCoverLetter(draft)) {
    throw new Error("Export blocked: cover letter has unresolved provenance or clichés.");
  }
  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: draft.candidateName, bold: true })],
    }),
    new Paragraph({
      text: `${draft.role}${draft.candidateEmail ? ` · ${draft.candidateEmail}` : ""}`,
    }),
    new Paragraph({ text: "" }),
    new Paragraph({ text: draft.salutation }),
    ...draft.paragraphs.map((p) => new Paragraph({ text: p.text })),
    new Paragraph({ text: "" }),
    new Paragraph({ text: draft.signOff }),
    new Paragraph({
      children: [new TextRun({ text: draft.candidateName, bold: true })],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: "Generated with AI assistance; facts verified by the candidate.",
          italics: true,
        }),
      ],
    }),
  ];

  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}
