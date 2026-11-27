import type {
  ApiKeyProvider,
  GenerationStatus,
  RegionMode,
  SourceKind,
  VerificationStatus,
} from "@/lib/supabase/database.types";

/**
 * Typed stub interfaces for future milestones (ingestion, multi-agent pipeline,
 * ATS scoring, PDF/DOCX export, and BYOK). No implementations in Milestone 1.
 */

export interface IngestionRequest {
  userId: string;
  kind: SourceKind;
  label: string;
  rawPayload: Record<string, unknown>;
}

export interface IngestionResult {
  sourceId: string;
  extractedBullets: number;
  verificationStatus: VerificationStatus;
}

export interface AgentPipelineInput {
  userId: string;
  jobId: string;
  templateId: string;
  regionMode: RegionMode;
  locale: string;
}

export interface ProvenanceLink {
  bulletId: string;
  sourceId: string;
  sourceKind: SourceKind;
  evidenceSummary: string;
}

export interface AtsReadinessReport {
  score: number;
  extractedSections: string[];
  missingKeywords: string[];
  parserWarnings: string[];
}

export interface GenerationPipelineResult {
  generationId: string;
  status: GenerationStatus;
  atsReport: AtsReadinessReport;
  provenance: ProvenanceLink[];
}

export type ExportFormat = "pdf" | "docx";

export interface ResumeExportRequest {
  generationId: string;
  format: ExportFormat;
  regionMode: RegionMode;
}

export interface ByokKeyRegistration {
  provider: ApiKeyProvider;
  plaintextKey: string;
}
