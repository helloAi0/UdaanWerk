import { z } from "zod";

export const RegionModeSchema = z.enum([
  "us_uk",
  "india_corporate",
  "india_campus",
  "eu",
]);

export const SourceKindSchema = z.enum([
  "github",
  "linkedin_pdf",
  "credential",
  "achievement",
  "manual",
]);

export const RoleFamilySchema = z.enum([
  "backend_engineering",
  "frontend_engineering",
  "fullstack_engineering",
  "data_ml",
  "devops_sre",
  "product_management",
  "mobile_engineering",
  "security_engineering",
]);

export const JobSignalInputSchema = z.object({
  jdText: z.string().min(40).max(20_000),
  locale: z.string().default("en-US"),
});

export const JobSignalOutputSchema = z.object({
  title: z.string(),
  roleFamily: RoleFamilySchema,
  seniority: z.enum(["intern", "junior", "mid", "senior", "staff", "lead"]),
  mustHaveSkills: z.array(z.string()),
  niceToHave: z.array(z.string()),
  keywords: z.array(z.string()),
  responsibilities: z.array(z.string()),
  redFlags: z.array(z.string()),
});

export const IndustryContextInputSchema = z.object({
  roleFamily: RoleFamilySchema,
  regionMode: RegionModeSchema,
});

export const IndustryContextOutputSchema = z.object({
  version: z.string(),
  quarter: z.string(),
  currentTerminology: z.array(z.string()),
  outdatedTerms: z.array(z.string()),
  expectedSignals: z.array(z.string()),
  clicheBlocklist: z.array(z.string()),
  regionRules: z.object({
    allowPhoto: z.boolean(),
    includeBiodata: z.boolean(),
    includeDeclaration: z.boolean(),
    includeAcademicPercentage: z.boolean(),
    dateFormat: z.string(),
  }),
});

export const EvidenceRefSchema = z.object({
  sourceId: z.string().min(1),
  kind: SourceKindSchema,
  locator: z.string().min(1),
});

export const ProfileSynthesizerOutputSchema = z.object({
  basics: z.object({
    name: z.string(),
    label: z.string(),
    email: z.string(),
    phone: z.string().optional(),
    location: z.string().optional(),
    summary: z.string(),
  }),
  workHistory: z.array(
    z.object({
      sourceId: z.string(),
      company: z.string(),
      position: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      summary: z.string(),
    })
  ),
  education: z.array(
    z.object({
      institution: z.string(),
      studyType: z.string(),
      area: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      score: z.string().optional(),
    })
  ),
  selectedProjects: z.array(
    z.object({
      sourceId: z.string(),
      name: z.string(),
      description: z.string(),
      url: z.string(),
      keywords: z.array(z.string()),
      stars: z.number().optional(),
    })
  ),
  selectedCredentials: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        issuer: z.string(),
        date: z.string(),
        url: z.string(),
        verificationStatus: z.enum(["unverified", "self_attested", "verified"]),
      })
    )
    .max(5),
  rankedAchievements: z.array(
    z.object({
      id: z.string(),
      summary: z.string(),
      date: z.string(),
      relevanceScore: z.number().min(0).max(1),
    })
  ),
  skillMap: z.record(z.string(), z.array(EvidenceRefSchema)),
});

export const BulletProvenanceSchema = z.object({
  bulletId: z.string(),
  section: z.enum(["work", "projects", "awards"]),
  text: z.string(),
  evidence: EvidenceRefSchema,
  unresolved: z.boolean().default(false),
});

export const DraftResumeSchema = z.object({
  basics: z.object({
    name: z.string(),
    label: z.string(),
    email: z.string(),
    phone: z.string().optional(),
    location: z.string().optional(),
    summary: z.string(),
  }),
  work: z.array(
    z.object({
      company: z.string(),
      position: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      bullets: z.array(
        z.object({
          bulletId: z.string(),
          text: z.string(),
          evidence: EvidenceRefSchema,
        })
      ),
    })
  ),
  projects: z.array(
    z.object({
      name: z.string(),
      url: z.string().optional(),
      keywords: z.array(z.string()),
      bullets: z.array(
        z.object({
          bulletId: z.string(),
          text: z.string(),
          evidence: EvidenceRefSchema,
        })
      ),
    })
  ),
  education: z.array(
    z.object({
      institution: z.string(),
      studyType: z.string(),
      area: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      score: z.string().optional(),
    })
  ),
  certificates: z
    .array(
      z.object({
        name: z.string(),
        issuer: z.string(),
        date: z.string(),
        url: z.string().optional(),
      })
    )
    .max(5),
  skills: z.array(
    z.object({
      category: z.string(),
      items: z.array(z.string()),
    })
  ),
  regionExtras: z
    .object({
      declaration: z.string().optional(),
      biodata: z.record(z.string(), z.string()).optional(),
    })
    .optional(),
  provenance: z.array(BulletProvenanceSchema),
});

export const AuditReportSchema = z.object({
  atsScore: z.number().int().min(0).max(100),
  breakdown: z.object({
    sections: z.number().int().min(0).max(25),
    keywords: z.number().int().min(0).max(35),
    formatting: z.number().int().min(0).max(20),
    readability: z.number().int().min(0).max(20),
  }),
  unsupportedClaims: z.array(
    z.object({
      bulletId: z.string(),
      reason: z.string(),
    })
  ),
  cliches: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  extractedParserPreview: z.object({
    sectionsDetected: z.array(z.string()),
    extractedSkills: z.array(z.string()),
    warnings: z.array(z.string()),
  }),
  pass: z.boolean(),
});

export const CorrectionInstructionsSchema = z.object({
  attempt: z.number().int().min(1).max(2),
  removeOrFixBullets: z.array(
    z.object({
      bulletId: z.string(),
      instruction: z.string(),
    })
  ),
  injectKeywords: z.array(z.string()),
  replaceCliches: z.array(z.string()),
  formattingFixes: z.array(z.string()),
});

export const TokenUsageSchema = z.object({
  provider: z.enum(["system", "gemini", "openai", "anthropic"]),
  model: z.string(),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  writingCalls: z.number().int().min(0).max(3),
  auditingCalls: z.number().int().min(0).max(2),
});

export type RegionMode = z.infer<typeof RegionModeSchema>;
export type SourceKind = z.infer<typeof SourceKindSchema>;
export type RoleFamily = z.infer<typeof RoleFamilySchema>;
export type JobSignalOutput = z.infer<typeof JobSignalOutputSchema>;
export type IndustryContextOutput = z.infer<typeof IndustryContextOutputSchema>;
export type EvidenceRef = z.infer<typeof EvidenceRefSchema>;
export type ProfileSynthesizerOutput = z.infer<typeof ProfileSynthesizerOutputSchema>;
export type BulletProvenance = z.infer<typeof BulletProvenanceSchema>;
export type DraftResume = z.infer<typeof DraftResumeSchema>;
export type AuditReport = z.infer<typeof AuditReportSchema>;
export type CorrectionInstructions = z.infer<typeof CorrectionInstructionsSchema>;
export type TokenUsage = z.infer<typeof TokenUsageSchema>;
