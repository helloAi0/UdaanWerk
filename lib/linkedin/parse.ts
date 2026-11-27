import "server-only";

export interface LinkedInParseResult {
  name: string | null;
  headline: string | null;
  email: string | null;
  location: string | null;
  summary: string | null;
  experience: LinkedInExperience[];
  education: LinkedInEducation[];
  certifications: LinkedInCertification[];
  confidence: number; // 0–1
  raw_text_length: number;
}

export interface LinkedInExperience {
  title: string;
  company: string;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
  location: string | null;
}

export interface LinkedInEducation {
  school: string;
  degree: string | null;
  field: string | null;
  start_date: string | null;
  end_date: string | null;
  gpa: string | null;
}

export interface LinkedInCertification {
  name: string;
  issuer: string | null;
  issued_date: string | null;
  credential_url: string | null;
}

function extractName(text: string): string | null {
  // LinkedIn PDFs typically start with the full name on the first non-empty line
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const candidate = lines[0] ?? null;
  if (!candidate || candidate.length > 80) return null;
  // Filter out common non-name first lines
  if (/^(linkedin|page|\d)$/i.test(candidate)) return null;
  return candidate;
}

function extractEmail(text: string): string | null {
  const match = text.match(/[\w.+-]+@[\w.-]+\.\w{2,}/);
  return match?.[0] ?? null;
}

function extractSections(text: string): Record<string, string> {
  const sectionHeaders = [
    "Experience",
    "Education",
    "Certifications",
    "Licenses & Certifications",
    "Skills",
    "Summary",
    "About",
    "Projects",
    "Publications",
    "Volunteer",
  ];

  const sections: Record<string, string> = {};
  let currentSection = "__header__";
  const lines = text.split("\n");

  for (const line of lines) {
    const trimmed = line.trim();
    const matched = sectionHeaders.find(
      (h) => trimmed === h || trimmed === h.toUpperCase()
    );
    if (matched) {
      currentSection = matched;
      sections[currentSection] = sections[currentSection] ?? "";
    } else {
      sections[currentSection] = (sections[currentSection] ?? "") + line + "\n";
    }
  }

  return sections;
}

function parseExperience(sectionText: string): LinkedInExperience[] {
  if (!sectionText) return [];
  const entries: LinkedInExperience[] = [];

  // LinkedIn experience blocks separated by company patterns
  // Format: "Title\nCompany · Employment Type\nDates\nLocation\nDescription"
  const blocks = sectionText.split(/\n{2,}/);
  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    const title = lines[0] ?? "";
    const companyLine = lines[1] ?? "";
    const company = companyLine.split("·")[0]?.trim() ?? companyLine;

    // Date pattern: "Jan 2020 - Mar 2023 · 3 yrs" or "2020 - Present"
    const datePattern = /(\w+ \d{4}|\d{4})\s*[-–]\s*(\w+ \d{4}|\d{4}|Present)/i;
    const dateLine = lines.find((l) => datePattern.test(l));
    const dateMatch = dateLine?.match(datePattern);

    if (title && company) {
      entries.push({
        title,
        company,
        start_date: dateMatch?.[1] ?? null,
        end_date: dateMatch?.[2] ?? null,
        description: lines.slice(3).join(" ").trim() || null,
        location: null,
      });
    }
  }

  return entries.slice(0, 20);
}

function parseEducation(sectionText: string): LinkedInEducation[] {
  if (!sectionText) return [];
  const entries: LinkedInEducation[] = [];
  const blocks = sectionText.split(/\n{2,}/);

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length < 1) continue;
    const school = lines[0] ?? "";
    const degreeLine = lines[1] ?? "";
    const [degree, field] = degreeLine.includes(",")
      ? degreeLine.split(",").map((s) => s.trim())
      : [degreeLine, null];

    const datePattern = /(\d{4})\s*[-–]\s*(\d{4})/;
    const dateLine = lines.find((l) => datePattern.test(l));
    const dateMatch = dateLine?.match(datePattern);

    if (school) {
      entries.push({
        school,
        degree: degree || null,
        field: field ?? null,
        start_date: dateMatch?.[1] ?? null,
        end_date: dateMatch?.[2] ?? null,
        gpa: null,
      });
    }
  }

  return entries.slice(0, 10);
}

function parseCertifications(sectionText: string): LinkedInCertification[] {
  if (!sectionText) return [];
  const entries: LinkedInCertification[] = [];
  const blocks = sectionText.split(/\n{2,}/);

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines[0]) continue;
    const name = lines[0];
    const issuer = lines[1] ?? null;

    const dateMatch = block.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}/);
    const urlMatch = block.match(/https?:\/\/[^\s]+/);

    entries.push({
      name,
      issuer,
      issued_date: dateMatch?.[0] ?? null,
      credential_url: urlMatch?.[0] ?? null,
    });
  }

  return entries.slice(0, 30);
}

function computeConfidence(result: Omit<LinkedInParseResult, "confidence">): number {
  let score = 0;
  if (result.name) score += 0.2;
  if (result.headline) score += 0.1;
  if (result.email) score += 0.1;
  if (result.experience.length > 0) score += 0.3;
  if (result.education.length > 0) score += 0.2;
  if (result.certifications.length > 0) score += 0.1;
  return Math.min(score, 1);
}

export async function parseLinkedInPdf(pdfBuffer: Buffer): Promise<LinkedInParseResult> {
  // Dynamically import pdf-parse to avoid issues with pdf-parse's test file side effects
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: pdfBuffer });
  let text = "";
  try {
    const data = await parser.getText({ first: 10 });
    text = data.text ?? "";
  } finally {
    await parser.destroy();
  }

  const sections = extractSections(text);
  const headerSection = sections["__header__"] ?? text.slice(0, 500);

  const name = extractName(headerSection);
  const email = extractEmail(text);

  const expText = sections["Experience"] ?? "";
  const eduText = sections["Education"] ?? "";
  const certText =
    sections["Certifications"] ??
    sections["Licenses & Certifications"] ??
    "";
  const summary = (sections["Summary"] ?? sections["About"] ?? "").trim() || null;

  const result: Omit<LinkedInParseResult, "confidence"> = {
    name,
    headline: null,
    email,
    location: null,
    summary: summary?.slice(0, 1000) ?? null,
    experience: parseExperience(expText),
    education: parseEducation(eduText),
    certifications: parseCertifications(certText),
    raw_text_length: text.length,
  };

  const confidence = computeConfidence(result);
  return { ...result, confidence };
}
