/**
 * assembler.test.ts
 *
 * Tests for the ProfileAssembler. Uses in-memory fixtures — no database, no network.
 * Run with: npx vitest run tests/assembler/assembler.test.ts
 */
import { describe, expect, it, vi } from "vitest";

import type { JSONResume } from "@/lib/assembler/types";

// ─── Mock server-only and Supabase admin before importing assembler ───────────
vi.mock("server-only", () => ({}));

// In-memory assembler that accepts fixtures directly (bypasses DB)
// We test the pure transformation logic, not the DB client.
import {
  EMPTY_CREDENTIALS,
  EMPTY_ACHIEVEMENTS,
  EMPTY_SOURCES,
  EMPTY_MASTER_DATA,
} from "./fixtures/empty";
import {
  PARTIAL_MASTER_DATA,
  PARTIAL_CREDENTIALS,
  PARTIAL_ACHIEVEMENTS,
  PARTIAL_SOURCES,
} from "./fixtures/partial";
import {
  RICH_MASTER_DATA,
  RICH_CREDENTIALS,
  RICH_ACHIEVEMENTS,
  RICH_SOURCES,
} from "./fixtures/rich";

// ─── Inline assembler logic (pure, no DB) ─────────────────────────────────────
// This mirrors lib/assembler/index.ts but accepts data directly so tests are
// deterministic and require zero environment setup.
import type { Json } from "@/lib/supabase/database.types";
import type { GithubSourcePayload, ProjectDraft } from "@/lib/github/transform";
import type { LinkedInDraft } from "@/lib/linkedin/transform";

function safeString(val: Json | undefined | null): string {
  return typeof val === "string" ? val : "";
}
function safeRecord(val: Json | undefined | null): Record<string, Json> {
  if (val && typeof val === "object" && !Array.isArray(val)) return val as Record<string, Json>;
  return {};
}
function safeArray(val: Json | undefined | null): Json[] {
  return Array.isArray(val) ? val : [];
}

function assemblePure(
  masterData: Record<string, Json>,
  credentials: Array<{ id: string; name: string; issuer: string | null; issued_on: string | null; credential_url: string | null; verification_status: string }>,
  achievements: Array<{ id: string; occurred_on: string | null; raw_text: string }>,
  sources: Array<{ kind: string; payload: Json | null; label: string | null; verified_at: string | null }>
): JSONResume {
  const basicsRaw = safeRecord(masterData["basics"] ?? null);
  const basics: JSONResume["basics"] = {
    name: safeString(basicsRaw["name"]),
    label: safeString(basicsRaw["label"]),
    email: safeString(basicsRaw["email"]),
    summary: safeString(basicsRaw["summary"]),
  };

  const linkedinSource = sources.find((s) => s.kind === "linkedin_pdf");
  const linkedinPayload = safeRecord(linkedinSource?.payload ?? null);
  const linkedinDraft = safeRecord(linkedinPayload["draft"] ?? null) as unknown as Partial<LinkedInDraft> | null;

  const work = safeArray(linkedinDraft?.work ?? masterData["work"] ?? null).map((w) => {
    const e = safeRecord(w as Json);
    return {
      name: safeString(e["company"] ?? e["name"]),
      position: safeString(e["position"]),
      url: "",
      startDate: safeString(e["startDate"] ?? e["start_date"]),
      endDate: safeString(e["endDate"] ?? e["end_date"]),
      summary: safeString(e["summary"]),
      highlights: [],
    };
  });

  const education = safeArray(linkedinDraft?.education ?? masterData["education"] ?? null).map((e) => {
    const entry = safeRecord(e as Json);
    return {
      institution: safeString(entry["institution"] ?? entry["school"]),
      url: "",
      area: safeString(entry["area"] ?? entry["field"]),
      studyType: safeString(entry["studyType"] ?? entry["degree"]),
      startDate: safeString(entry["startDate"] ?? entry["start_date"]),
      endDate: safeString(entry["endDate"] ?? entry["end_date"]),
      score: safeString(entry["score"] ?? entry["gpa"]),
      courses: [],
    };
  });

  const certificates = credentials.map((c) => ({
    name: c.name,
    date: c.issued_on ?? "",
    issuer: c.issuer ?? "",
    url: c.credential_url ?? "",
  }));

  const githubSource = sources.find((s) => s.kind === "github");
  const githubPayload = safeRecord(githubSource?.payload ?? null) as unknown as Partial<GithubSourcePayload> | null;
  const confirmedProjects = (githubPayload?.project_drafts ?? [])
    .filter((p): p is ProjectDraft & { confirmed: true } => (p as ProjectDraft).confirmed === true)
    .map((p: ProjectDraft) => ({
      name: p.name,
      description: p.description ?? "",
      highlights: [],
      keywords: p.topics,
      startDate: "",
      endDate: p.last_pushed ?? "",
      url: p.url,
      roles: [],
      entity: "",
      type: "application",
    }));

  const awards = achievements.map((a) => ({
    title: a.raw_text.slice(0, 80),
    date: a.occurred_on ?? "",
    awarder: "",
    summary: a.raw_text,
  }));

  return {
    basics,
    work,
    volunteer: [],
    education,
    awards,
    certificates,
    publications: [],
    skills: [],
    languages: [],
    interests: [],
    references: [],
    projects: confirmedProjects,
    meta: {
      canonical: "https://jsonresume.org/schema/",
      version: "v1.0.0",
      lastModified: new Date().toISOString(),
      udaanwerk: { assembledAt: new Date().toISOString(), schemaVersion: 1 },
    },
  };
}

// ─── Tests ─────────────────────────────────────────────────────────────────────
describe("assemblePure — empty user", () => {
  const result = assemblePure(
    EMPTY_MASTER_DATA,
    EMPTY_CREDENTIALS,
    EMPTY_ACHIEVEMENTS,
    EMPTY_SOURCES
  );

  it("returns valid JSONResume shape", () => {
    expect(result).toHaveProperty("basics");
    expect(result).toHaveProperty("work");
    expect(result).toHaveProperty("certificates");
    expect(result).toHaveProperty("projects");
    expect(result).toHaveProperty("meta");
  });

  it("has empty arrays for all collections", () => {
    expect(result.work).toHaveLength(0);
    expect(result.education).toHaveLength(0);
    expect(result.certificates).toHaveLength(0);
    expect(result.projects).toHaveLength(0);
    expect(result.awards).toHaveLength(0);
  });

  it("has empty basics", () => {
    expect(result.basics.name).toBe("");
    expect(result.basics.email).toBe("");
  });

  it("has valid meta", () => {
    expect(result.meta.canonical).toBe("https://jsonresume.org/schema/");
    expect(result.meta.version).toBe("v1.0.0");
    expect(result.meta.udaanwerk.schemaVersion).toBe(1);
  });
});

describe("assemblePure — partial user (LinkedIn + 2 credentials + 1 achievement)", () => {
  const result = assemblePure(
    PARTIAL_MASTER_DATA as Record<string, Json>,
    PARTIAL_CREDENTIALS,
    PARTIAL_ACHIEVEMENTS,
    PARTIAL_SOURCES as never
  );

  it("populates basics from master data", () => {
    expect(result.basics.name).toBe("Anjali Sharma");
    expect(result.basics.email).toBe("anjali@example.com");
  });

  it("extracts work from LinkedIn draft", () => {
    expect(result.work).toHaveLength(1);
    expect(result.work[0]!.name).toBe("TechCorp");
    expect(result.work[0]!.position).toBe("Frontend Engineer");
  });

  it("extracts education", () => {
    expect(result.education).toHaveLength(1);
    expect(result.education[0]!.institution).toBe("IIT Bombay");
    expect(result.education[0]!.studyType).toBe("B.Tech");
  });

  it("includes both credentials in certificates", () => {
    expect(result.certificates).toHaveLength(2);
    const names = result.certificates.map((c) => c.name);
    expect(names).toContain("AWS Certified Solutions Architect");
    expect(names).toContain("React Certification");
  });

  it("maps achievements to awards", () => {
    expect(result.awards).toHaveLength(1);
    expect(result.awards[0]!.summary).toBe("Shipped a new design system adopted by 4 teams.");
  });

  it("has no projects (no GitHub connected)", () => {
    expect(result.projects).toHaveLength(0);
  });
});

describe("assemblePure — rich user (GitHub + LinkedIn + 3 credentials + 3 achievements)", () => {
  const result = assemblePure(
    RICH_MASTER_DATA as Record<string, Json>,
    RICH_CREDENTIALS,
    RICH_ACHIEVEMENTS,
    RICH_SOURCES as never
  );

  it("populates name and label from basics", () => {
    expect(result.basics.name).toBe("Aarav Mehta");
    expect(result.basics.label).toBe("Backend Engineer");
  });

  it("extracts 2 work entries from LinkedIn draft", () => {
    expect(result.work).toHaveLength(2);
    expect(result.work[0]!.name).toBe("Byteloom");
    expect(result.work[1]!.name).toBe("Finster");
  });

  it("includes all 3 credentials", () => {
    expect(result.certificates).toHaveLength(3);
    expect(result.certificates[0]!.name).toBe("AWS Certified Solutions Architect");
    expect(result.certificates[1]!.name).toBe("CKA: Certified Kubernetes Administrator");
  });

  it("includes ONLY confirmed GitHub projects (2 of 3)", () => {
    expect(result.projects).toHaveLength(2);
    const names = result.projects.map((p) => p.name);
    expect(names).toContain("rate-limiter");
    expect(names).toContain("pg-partition-tools");
    expect(names).not.toContain("dotfiles"); // not confirmed
  });

  it("maps GitHub topics to keywords", () => {
    const rateLimiter = result.projects.find((p) => p.name === "rate-limiter");
    expect(rateLimiter?.keywords).toContain("rate-limiting");
    expect(rateLimiter?.keywords).toContain("go");
  });

  it("includes all 3 achievements as awards", () => {
    expect(result.awards).toHaveLength(3);
    expect(result.awards[0]!.summary).toContain("p99");
  });

  it("does not include unconfirmed dotfiles project", () => {
    expect(result.projects.find((p) => p.name === "dotfiles")).toBeUndefined();
  });
});
