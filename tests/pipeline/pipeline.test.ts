import { describe, expect, it } from "vitest";
import type { JSONResume } from "@/lib/assembler/types";
import { runGenerationPipeline } from "@/lib/pipeline/runner";
import { runAuditor } from "@/lib/pipeline/auditor";
import { getIndustryContext } from "@/lib/pipeline/industry";
import { deterministicJobPrePass } from "@/lib/pipeline/analyst";
import {
  renderResumeDocx,
  renderResumeHtml,
  renderResumePdf,
} from "@/lib/pipeline/renderer";
import type { SourceInventory } from "@/lib/pipeline/synthesizer";

const SAMPLE_JD = `
Senior Backend Engineer
We are hiring a Senior Backend Engineer to build distributed systems in Go and TypeScript.
Responsibilities:
- Design idempotent payment webhook pipelines with Postgres partitioning and Redis rate limiting.
- Improve p99 latency and instrument services with OpenTelemetry and Docker on Kubernetes.
Nice to have:
- Experience with AWS and CI/CD pipelines.
`;

const RICH_RESUME: JSONResume = {
  basics: {
    name: "Aarav Mehta",
    label: "Backend Engineer",
    email: "aarav@example.com",
    summary: "Backend engineer with 6 years experience building distributed systems.",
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
      title: "Reduced p99 payment webhook latency by 42%",
      date: "2024-01-10",
      awarder: "",
      summary: "Reduced p99 payment webhook latency by 42% using Go worker pools and Redis.",
    },
  ],
  certificates: [
    {
      name: "AWS Certified Solutions Architect",
      date: "2022-05-01",
      issuer: "Amazon",
      url: "https://www.credly.com/badges/abc",
    },
  ],
  publications: [],
  skills: [],
  languages: [],
  interests: [],
  references: [],
  projects: [
    {
      name: "rate-limiter",
      description: "Distributed token-bucket rate limiter in Go and Redis.",
      highlights: [],
      keywords: ["go", "redis", "rate-limiting"],
      startDate: "",
      endDate: "2024-01-20",
      url: "https://github.com/aaravmehta/rate-limiter",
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
  sourceIdsByKind: {
    github: "src-gh",
    linkedin_pdf: "src-li",
  },
  credentialIds: ["cred-r1"],
  achievementIds: ["ach-r1"],
};

describe("Milestone 3 Generation Pipeline", () => {
  it("resolves 100% of bullets to a valid user source", async () => {
    const result = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: RICH_RESUME,
      inventory: INVENTORY,
    });

    expect(result.draft.provenance.length).toBeGreaterThan(0);
    expect(result.draft.provenance.every((p) => !p.unresolved)).toBe(true);
    expect(result.audit.unsupportedClaims).toHaveLength(0);
    expect(result.tokenUsage.writingCalls).toBeLessThanOrEqual(3);
    expect(result.tokenUsage.auditingCalls).toBeLessThanOrEqual(2);
  });

  it("catches an injected unsupported bullet and blocks PDF/DOCX export", async () => {
    const result = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: RICH_RESUME,
      inventory: INVENTORY,
    });

    const tamperedDraft = {
      ...result.draft,
      work: [
        ...result.draft.work,
        {
          company: "Hallucinated Corp",
          position: "Principal Architect",
          startDate: "2020-01",
          endDate: "2021-01",
          bullets: [
            {
              bulletId: "fake-99",
              text: "Increased revenue by 900%.",
              evidence: {
                sourceId: "non-existent-source-id",
                kind: "manual" as const,
                locator: "fake:0",
              },
            },
          ],
        },
      ],
      provenance: [
        ...result.draft.provenance,
        {
          bulletId: "fake-99",
          section: "work" as const,
          text: "Increased revenue by 900%.",
          evidence: {
            sourceId: "non-existent-source-id",
            kind: "manual" as const,
            locator: "fake:0",
          },
          unresolved: false,
        },
      ],
    };

    const jobSignals = deterministicJobPrePass(SAMPLE_JD);
    const industryCtx = getIndustryContext(jobSignals.roleFamily, "us_uk");
    const validIds = new Set(["src-gh", "src-li", "cred-r1", "ach-r1"]);

    const audited = await runAuditor(
      tamperedDraft,
      jobSignals,
      industryCtx,
      "us_uk",
      validIds
    );

    expect(audited.report.pass).toBe(false);
    expect(audited.report.unsupportedClaims.some((c) => c.bulletId === "fake-99")).toBe(true);
    expect(audited.auditedDraft.provenance.find((p) => p.bulletId === "fake-99")?.unresolved).toBe(true);

    await expect(
      renderResumePdf(audited.auditedDraft, "plain_ats", "us_uk")
    ).rejects.toThrow(/unresolved provenance/i);
    await expect(
      renderResumeDocx(audited.auditedDraft, "plain_ats", "us_uk")
    ).rejects.toThrow(/unresolved provenance/i);
  });

  it("produces identical deterministic ATS scores for identical inputs", async () => {
    const run1 = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: RICH_RESUME,
      inventory: INVENTORY,
    });
    const run2 = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: RICH_RESUME,
      inventory: INVENTORY,
    });

    expect(run1.audit.atsScore).toBe(run2.audit.atsScore);
    expect(run1.audit.breakdown).toEqual(run2.audit.breakdown);
  });

  it("enforces region mode differences in rendered output", async () => {
    const usUk = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: RICH_RESUME,
      inventory: INVENTORY,
    });
    const indiaCorp = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-IN",
      regionMode: "india_corporate",
      templateId: "india_corporate",
      tier: "free",
      masterProfile: RICH_RESUME,
      inventory: INVENTORY,
    });

    const usHtml = renderResumeHtml(usUk.draft, "plain_ats", "us_uk");
    const inHtml = renderResumeHtml(indiaCorp.draft, "india_corporate", "india_corporate");

    expect(usHtml).not.toContain("Declaration");
    expect(usHtml).not.toContain("84%");
    expect(inHtml).toContain("Declaration");
    expect(inHtml).toContain("84%");
  });

  it("exports text-selectable PDF and passes parser round-trip", async () => {
    const result = await runGenerationPipeline({
      jdText: SAMPLE_JD,
      locale: "en-US",
      regionMode: "us_uk",
      templateId: "plain_ats",
      tier: "free",
      masterProfile: RICH_RESUME,
      inventory: INVENTORY,
    });

    const pdfBuffer = await renderResumePdf(result.draft, "plain_ats", "us_uk");
    expect(pdfBuffer.byteLength).toBeGreaterThan(1000);

    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: pdfBuffer });
    let extracted = "";
    try {
      const parsed = await parser.getText();
      extracted = parsed.text;
    } finally {
      await parser.destroy();
    }

    expect(extracted).toContain("Aarav Mehta");
    expect(extracted).toContain("aarav@example.com");
    expect(extracted).toContain("Backend Engineer");

    const docxBuffer = await renderResumeDocx(result.draft, "plain_ats", "us_uk");
    expect(docxBuffer.byteLength).toBeGreaterThan(1000);
  }, 30_000);
});
