import "server-only";
import type { LinkedInParseResult } from "./parse";

export interface LinkedInDraft {
  basics: {
    name: string | null;
    label: string | null;
    email: string | null;
    location: string | null;
    summary: string | null;
  };
  work: Array<{
    company: string;
    position: string;
    startDate: string | null;
    endDate: string | null;
    summary: string | null;
  }>;
  education: Array<{
    institution: string;
    area: string | null;
    studyType: string | null;
    startDate: string | null;
    endDate: string | null;
    gpa: string | null;
  }>;
  certificates: Array<{
    name: string;
    issuer: string | null;
    date: string | null;
    url: string | null;
  }>;
}

export function parsedToLinkedInDraft(parsed: LinkedInParseResult): LinkedInDraft {
  return {
    basics: {
      name: parsed.name,
      label: parsed.headline,
      email: parsed.email,
      location: parsed.location,
      summary: parsed.summary,
    },
    work: parsed.experience.map((e) => ({
      company: e.company,
      position: e.title,
      startDate: e.start_date,
      endDate: e.end_date,
      summary: e.description,
    })),
    education: parsed.education.map((e) => ({
      institution: e.school,
      area: e.field,
      studyType: e.degree,
      startDate: e.start_date,
      endDate: e.end_date,
      gpa: e.gpa,
    })),
    certificates: parsed.certifications.map((c) => ({
      name: c.name,
      issuer: c.issuer,
      date: c.issued_date,
      url: c.credential_url,
    })),
  };
}
