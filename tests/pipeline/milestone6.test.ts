import { describe, expect, it } from "vitest";
import type { JSONResume } from "@/lib/assembler/types";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import { getIndustryContext } from "@/lib/pipeline/industry";
import { synthesizeProfile, type SourceInventory } from "@/lib/pipeline/synthesizer";
import { runGenerationPipeline } from "@/lib/pipeline/runner";
import {
  auditCoverLetter,
  buildCoverLetterDraft,
  renderCoverLetterDocx,
  renderCoverLetterPdf,
} from "@/lib/pipeline/cover-letter";
import { generateOutreach } from "@/lib/pipeline/outreach";

const SAMPLE_JD = `
Senior Backend Engineer
Build distributed systems in Go and Redis with Postgres partitioning and OpenTelemetry.
`;

const PROFILE: JSONResume = {
  basics: {
    name: "Aarav Mehta",
    label: "Backend Engineer",
    email: "aarav@example.com",
    summary: "Backend engineer with 6 years experience in Go and Redis.",
  },
  work: [
    {
      name: "Byteloom",
      position: "Senior Backend Engineer",
      url: "",
      startDate: "2022-03",
      endDate: "Present",
      summary: "Led payment webhook infrastructure in Go and Redis.",
      highlights: [],
    },
  ],
  volunteer: [],
  education: [
    {
      institution: "BITS Pilani",
      url: "",
      area: "Computer Science",
      studyType: "B.E.",
      startDate: "2015-08",
      endDate: "2019-05",
      score: "84%",
      courses: [],
    },
  ],
  awards: [
    {
      title: "Reduced p99 latency by 42%",
      date: "2024-01-10",
      awarder: "",
      summary: "Reduced p99 payment webhook latency by 42% using Go worker pools.",
    },
  ],
  certificates: [],
  publications: [],
  skills: [],
  languages: [],
  interests: [],
  references: [],
  projects: [
    {
      name: "rate-limiter",
      description: "Distributed token-bucket rate limiter in Go and Redis",
      highlights: [],
      keywords: ["go", "redis"],
      startDate: "",
      endDate: "2024-01-20",
      url: "https://github.com/aaravmehta/rate-limiter",
      roles: [],
      entity: "",
      type: "application",
    },
    {
      name: "pg-partition-tools",
      description: "Zero-downtime Postgres partitioning toolkit",
      highlights: [],
      keywords: ["postgres"],
      startDate: "",
      endDate: "2023-09-01",
      url: "https://github.com/aaravmehta/pg-partition-tools",
      roles: [],
      entity: "",
      type: "application",
    },
  ],
  meta: {
    canonical: "https://jsonresume.org/schema/",
    version: "v1.0.0",
    lastModified: "2024-02-01T00:00:00Z",
    udaanwerk: { assembledAt: "2024-02-01T00:00:00Z", schemaVersion: 1 },
  },
};

const INVENTORY: SourceInventory = {
  sourceIdsByKind: { github: "src-gh", linkedin_pdf: "src-li" },
  credentialIds: [],
  achievementIds: ["ach-r1"],
};

const VALID_IDS = new Set(["src-gh", "src-li", "ach-r1", "master:work", "master:projects"]);

describe("Milestone 6 Cover Letter & Outreach", () => {
  it("cites at least one profile project by name in cover letter paragraphs 1-2", async () => {
    const gen = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: PROFILE,
      inventory: INVENTORY,
    });

    const jobSignals = deterministicJobPrePass(SAMPLE_JD);
    const industryCtx = getIndustryContext(jobSignals.roleFamily, "us_uk");
    const synthesized = synthesizeProfile(PROFILE, jobSignals, INVENTORY);

    const cl = buildCoverLetterDraft({
      synthesized,
      jobSignals,
      industryCtx,
      resumeDraft: gen.draft,
      company: "Stripe",
      validSourceIds: VALID_IDS,
    });

    const firstTwoText = `${cl.paragraphs[0]!.text} ${cl.paragraphs[1]!.text}`;
    expect(
      firstTwoText.includes("rate-limiter") || firstTwoText.includes("pg-partition-tools")
    ).toBe(true);
    expect(cl.paragraphs.every((p) => !p.unresolved)).toBe(true);
    expect(cl.clichesFound).toHaveLength(0);
  });

  it("catches clichés and unsupported evidence in cover letters and blocks export", async () => {
    const gen = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: PROFILE,
      inventory: INVENTORY,
    });
    const jobSignals = deterministicJobPrePass(SAMPLE_JD);
    const industryCtx = getIndustryContext(jobSignals.roleFamily, "us_uk");
    const synthesized = synthesizeProfile(PROFILE, jobSignals, INVENTORY);

    const cl = buildCoverLetterDraft({
      synthesized,
      jobSignals,
      industryCtx,
      resumeDraft: gen.draft,
      company: "Stripe",
      validSourceIds: VALID_IDS,
    });

    const tampered = auditCoverLetter(
      {
        ...cl,
        paragraphs: [
          {
            ...cl.paragraphs[0]!,
            text: "I am a results-driven team player applying to Stripe.",
            evidence: [{ sourceId: "bad-id", kind: "manual", locator: "fake:0" }],
          },
          cl.paragraphs[1]!,
          cl.paragraphs[2]!,
        ],
      },
      industryCtx,
      VALID_IDS
    );

    expect(tampered.clichesFound).toContain("results-driven");
    expect(tampered.paragraphs[0]!.unresolved).toBe(true);
    await expect(renderCoverLetterPdf(tampered, "us_uk")).rejects.toThrow(/blocked/i);
    await expect(renderCoverLetterDocx(tampered)).rejects.toThrow(/blocked/i);
  });

  it("never fabricates a hiring manager name when input is blank and respects mode limits", async () => {
    const gen = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: PROFILE,
      inventory: INVENTORY,
    });
    const jobSignals = deterministicJobPrePass(SAMPLE_JD);
    const industryCtx = getIndustryContext(jobSignals.roleFamily, "us_uk");

    const dm = generateOutreach({
      draft: gen.draft,
      jobSignals,
      industryCtx,
      target: {
        hiringManagerName: "",
        company: "Stripe",
        role: "Senior Backend Engineer",
        mode: "linkedin_dm",
      },
      validSourceIds: VALID_IDS,
    });

    expect(dm.body).toContain("Hi Stripe Senior Backend Engineer team,");
    expect(dm.body.length).toBeLessThanOrEqual(300);
    expect(dm.clichesFound).toHaveLength(0);
    expect(dm.unresolved).toBe(false);

    const email = generateOutreach({
      draft: gen.draft,
      jobSignals,
      industryCtx,
      target: {
        company: "Stripe",
        role: "Senior Backend Engineer",
        mode: "cold_email",
      },
      validSourceIds: VALID_IDS,
    });
    expect(email.subject).toContain("Stripe");
    expect(email.body.trim().split(/\s+/).length).toBeLessThanOrEqual(120);

    const referral = generateOutreach({
      draft: gen.draft,
      jobSignals,
      industryCtx,
      target: {
        company: "Stripe",
        role: "Senior Backend Engineer",
        mode: "referral_request",
      },
      validSourceIds: VALID_IDS,
    });
    expect(referral.body.trim().split(/\s+/).length).toBeLessThanOrEqual(90);
  });
});
