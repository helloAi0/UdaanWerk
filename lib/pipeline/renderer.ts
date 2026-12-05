import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import type { DraftResume, RegionMode } from "./schemas";

export function hasUnresolvedProvenance(draft: DraftResume): boolean {
  return draft.provenance.some((p) => p.unresolved);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Renders a single-column, ATS-safe HTML resume using standard fonts and region rules.
 */
export function renderResumeHtml(
  draft: DraftResume,
  _templateId: string,
  regionMode: RegionMode
): string {
  const showIndiaExtras =
    regionMode === "india_corporate" || regionMode === "india_campus";

  const workHtml = draft.work
    .map(
      (w) => `
      <div class="entry">
        <div class="entry-header">
          <strong>${escapeHtml(w.position)}</strong> — ${escapeHtml(w.company)}
          <span class="dates">${escapeHtml(w.startDate)} – ${escapeHtml(w.endDate)}</span>
        </div>
        <ul>
          ${w.bullets.map((b) => `<li>${escapeHtml(b.text)}</li>`).join("")}
        </ul>
      </div>`
    )
    .join("");

  const projectsHtml = draft.projects
    .map(
      (p) => `
      <div class="entry">
        <div class="entry-header">
          <strong>${escapeHtml(p.name)}</strong>
          ${p.url ? `<span class="dates">${escapeHtml(p.url)}</span>` : ""}
        </div>
        <ul>
          ${p.bullets.map((b) => `<li>${escapeHtml(b.text)}</li>`).join("")}
        </ul>
      </div>`
    )
    .join("");

  const eduHtml = draft.education
    .map(
      (e) => `
      <div class="entry">
        <div class="entry-header">
          <strong>${escapeHtml(e.institution)}</strong> — ${escapeHtml(e.studyType)} ${escapeHtml(e.area)}
          <span class="dates">${escapeHtml(e.startDate)} – ${escapeHtml(e.endDate)}</span>
        </div>
        ${showIndiaExtras && e.score ? `<div class="meta">Percentage / CGPA: ${escapeHtml(e.score)}</div>` : ""}
      </div>`
    )
    .join("");

  const certsHtml = draft.certificates
    .slice(0, 5)
    .map(
      (c) =>
        `<li><strong>${escapeHtml(c.name)}</strong>${c.issuer ? ` — ${escapeHtml(c.issuer)}` : ""}${c.date ? ` (${escapeHtml(c.date)})` : ""}</li>`
    )
    .join("");

  const skillsHtml = draft.skills
    .map(
      (s) =>
        `<p><strong>${escapeHtml(s.category)}:</strong> ${escapeHtml(s.items.join(", "))}</p>`
    )
    .join("");

  const declarationHtml =
    showIndiaExtras && draft.regionExtras?.declaration
      ? `<section><h2>Declaration</h2><p>${escapeHtml(draft.regionExtras.declaration)}</p></section>`
      : "";

  const biodataHtml =
    regionMode === "india_corporate" && draft.regionExtras?.biodata
      ? `<section><h2>Candidate Details</h2><p>${Object.entries(draft.regionExtras.biodata)
          .map(([k, v]) => `<strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}`)
          .join(" · ")}</p></section>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(draft.basics.name)} — ${escapeHtml(draft.basics.label)}</title>
  <style>
    @page { size: ${regionMode === "eu" || regionMode.startsWith("india") ? "A4" : "Letter"}; margin: 0.6in; }
    body { font-family: Arial, Helvetica, sans-serif; color: #0B1020; font-size: 10.5pt; line-height: 1.4; margin: 0; }
    header { border-bottom: 1.5px solid #2B2D6E; padding-bottom: 8px; margin-bottom: 14px; }
    h1 { font-size: 18pt; margin: 0 0 2px; }
    .role { font-size: 11pt; color: #2B2D6E; font-weight: 600; margin: 0 0 4px; }
    .contact { font-size: 9.5pt; color: #5A6178; margin: 0; }
    section { margin-bottom: 12px; }
    h2 { font-size: 11pt; text-transform: uppercase; letter-spacing: 0.04em; color: #2B2D6E; border-bottom: 1px solid #E4E7F0; padding-bottom: 2px; margin: 0 0 6px; }
    .entry { margin-bottom: 8px; }
    .entry-header { display: flex; justify-content: space-between; gap: 12px; }
    .dates { font-size: 9.5pt; color: #5A6178; }
    ul { margin: 4px 0 0 18px; padding: 0; }
    li { margin-bottom: 2px; }
    .meta { font-size: 9.5pt; color: #5A6178; margin-top: 2px; }
    .disclosure { margin-top: 16px; font-size: 8pt; color: #5A6178; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(draft.basics.name)}</h1>
    <p class="role">${escapeHtml(draft.basics.label)}</p>
    <p class="contact">${[draft.basics.email, draft.basics.phone, draft.basics.location].filter(Boolean).map((v) => escapeHtml(v!)).join(" · ")}</p>
  </header>
  ${draft.basics.summary ? `<section><h2>Summary</h2><p>${escapeHtml(draft.basics.summary)}</p></section>` : ""}
  ${workHtml ? `<section><h2>Experience</h2>${workHtml}</section>` : ""}
  ${projectsHtml ? `<section><h2>Projects</h2>${projectsHtml}</section>` : ""}
  ${eduHtml ? `<section><h2>Education</h2>${eduHtml}</section>` : ""}
  ${certsHtml ? `<section><h2>Certifications</h2><ul>${certsHtml}</ul></section>` : ""}
  ${skillsHtml ? `<section><h2>Skills</h2>${skillsHtml}</section>` : ""}
  ${biodataHtml}
  ${declarationHtml}
  <p class="disclosure">Generated with AI assistance; facts verified by the candidate.</p>
</body>
</html>`;
}

export async function renderResumePdf(
  draft: DraftResume,
  templateId: string,
  regionMode: RegionMode
): Promise<Buffer> {
  if (hasUnresolvedProvenance(draft)) {
    throw new Error("Export blocked: draft contains bullets with unresolved provenance.");
  }

  const html = renderResumeHtml(draft, templateId, regionMode);
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdfBuffer = await page.pdf({
      format: regionMode === "eu" || regionMode.startsWith("india") ? "A4" : "Letter",
      printBackground: true,
    });
    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}

export async function renderResumeDocx(
  draft: DraftResume,
  _templateId: string,
  regionMode: RegionMode
): Promise<Buffer> {
  if (hasUnresolvedProvenance(draft)) {
    throw new Error("Export blocked: draft contains bullets with unresolved provenance.");
  }

  const showIndiaExtras =
    regionMode === "india_corporate" || regionMode === "india_campus";

  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: draft.basics.name, bold: true })],
    }),
    new Paragraph({
      children: [new TextRun({ text: draft.basics.label, bold: true })],
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: [draft.basics.email, draft.basics.phone, draft.basics.location]
            .filter(Boolean)
            .join(" · "),
        }),
      ],
    }),
  ];

  if (draft.basics.summary) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_2, text: "Summary" }),
      new Paragraph({ text: draft.basics.summary })
    );
  }

  if (draft.work.length > 0) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, text: "Experience" }));
    for (const w of draft.work) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${w.position} — ${w.company}`, bold: true }),
            new TextRun({ text: ` (${w.startDate} – ${w.endDate})` }),
          ],
        })
      );
      for (const b of w.bullets) {
        children.push(new Paragraph({ text: b.text, bullet: { level: 0 } }));
      }
    }
  }

  if (draft.projects.length > 0) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, text: "Projects" }));
    for (const p of draft.projects) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: p.name, bold: true })],
        })
      );
      for (const b of p.bullets) {
        children.push(new Paragraph({ text: b.text, bullet: { level: 0 } }));
      }
    }
  }

  if (draft.education.length > 0) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, text: "Education" }));
    for (const e of draft.education) {
      children.push(
        new Paragraph({
          text: `${e.institution} — ${e.studyType} ${e.area} (${e.startDate} – ${e.endDate})${
            showIndiaExtras && e.score ? ` · ${e.score}` : ""
          }`,
        })
      );
    }
  }

  if (draft.certificates.length > 0) {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, text: "Certifications" }));
    for (const c of draft.certificates.slice(0, 5)) {
      children.push(
        new Paragraph({
          text: `${c.name}${c.issuer ? ` — ${c.issuer}` : ""}`,
          bullet: { level: 0 },
        })
      );
    }
  }

  if (showIndiaExtras && draft.regionExtras?.declaration) {
    children.push(
      new Paragraph({ heading: HeadingLevel.HEADING_2, text: "Declaration" }),
      new Paragraph({ text: draft.regionExtras.declaration })
    );
  }

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: "Generated with AI assistance; facts verified by the candidate.",
          italics: true,
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [{ children }],
  });
  return Packer.toBuffer(doc);
}
