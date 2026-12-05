export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type RegionMode = "us_uk" | "india_corporate" | "india_campus" | "eu";
export type SourceKind =
  | "github"
  | "linkedin_pdf"
  | "credential"
  | "achievement"
  | "manual";
export type VerificationStatus = "unverified" | "self_attested" | "verified";
export type GenerationStatus =
  | "queued"
  | "running"
  | "needs_retry"
  | "complete"
  | "failed";
export type ApiKeyProvider = "gemini" | "openai" | "anthropic";
export type ApiKeyStatus = "active" | "invalid" | "revoked";
export type ApplicationStatus =
  | "saved"
  | "applied"
  | "interviewing"
  | "offer"
  | "rejected"
  | "ghosted";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          headline: string | null;
          region_mode: RegionMode | null;
          locale: string;
          onboarded_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          headline?: string | null;
          region_mode?: RegionMode | null;
          locale?: string;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          headline?: string | null;
          region_mode?: RegionMode | null;
          locale?: string;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      master_profiles: {
        Row: {
          user_id: string;
          data: Json;
          version: number;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          data?: Json;
          version?: number;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          data?: Json;
          version?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "master_profiles_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sources: {
        Row: {
          id: string;
          user_id: string;
          kind: SourceKind;
          label: string | null;
          payload: Json | null;
          verified_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          kind: SourceKind;
          label?: string | null;
          payload?: Json | null;
          verified_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          kind?: SourceKind;
          label?: string | null;
          payload?: Json | null;
          verified_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sources_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      credentials: {
        Row: {
          id: string;
          user_id: string;
          source_id: string | null;
          name: string;
          issuer: string | null;
          issued_on: string | null;
          expires_on: string | null;
          credential_url: string | null;
          verification_status: VerificationStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          source_id?: string | null;
          name: string;
          issuer?: string | null;
          issued_on?: string | null;
          expires_on?: string | null;
          credential_url?: string | null;
          verification_status?: VerificationStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          source_id?: string | null;
          name?: string;
          issuer?: string | null;
          issued_on?: string | null;
          expires_on?: string | null;
          credential_url?: string | null;
          verification_status?: VerificationStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "credentials_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credentials_source_id_fkey";
            columns: ["source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      achievements: {
        Row: {
          id: string;
          user_id: string;
          occurred_on: string | null;
          raw_text: string;
          tags: string[] | null;
          evidence_source_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          occurred_on?: string | null;
          raw_text: string;
          tags?: string[] | null;
          evidence_source_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          occurred_on?: string | null;
          raw_text?: string;
          tags?: string[] | null;
          evidence_source_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "achievements_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "achievements_evidence_source_id_fkey";
            columns: ["evidence_source_id"];
            isOneToOne: false;
            referencedRelation: "sources";
            referencedColumns: ["id"];
          },
        ];
      };
      jobs: {
        Row: {
          id: string;
          user_id: string;
          title: string | null;
          company: string | null;
          jd_text: string;
          locale: string | null;
          parsed: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string | null;
          company?: string | null;
          jd_text: string;
          locale?: string | null;
          parsed?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string | null;
          company?: string | null;
          jd_text?: string;
          locale?: string | null;
          parsed?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "jobs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      generations: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          template_id: string | null;
          status: GenerationStatus;
          score: number | null;
          draft: Json | null;
          provenance: Json | null;
          model: string | null;
          token_usage: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id: string;
          template_id?: string | null;
          status: GenerationStatus;
          score?: number | null;
          draft?: Json | null;
          provenance?: Json | null;
          model?: string | null;
          token_usage?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string;
          template_id?: string | null;
          status?: GenerationStatus;
          score?: number | null;
          draft?: Json | null;
          provenance?: Json | null;
          model?: string | null;
          token_usage?: Json | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "generations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "generations_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      api_keys: {
        Row: {
          id: string;
          user_id: string;
          provider: ApiKeyProvider;
          encrypted_key: string;
          key_last4: string | null;
          status: ApiKeyStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider: ApiKeyProvider;
          encrypted_key: string;
          key_last4?: string | null;
          status?: ApiKeyStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: ApiKeyProvider;
          encrypted_key?: string;
          key_last4?: string | null;
          status?: ApiKeyStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "api_keys_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      analytics_events: {
        Row: {
          id: number;
          template_id: string | null;
          role_family: string | null;
          region_mode: string | null;
          score_bucket: string | null;
          retry_reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: number;
          template_id?: string | null;
          role_family?: string | null;
          region_mode?: string | null;
          score_bucket?: string | null;
          retry_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          template_id?: string | null;
          role_family?: string | null;
          region_mode?: string | null;
          score_bucket?: string | null;
          retry_reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      github_tokens: {
        Row: {
          user_id: string;
          encrypted_token: string;
          scopes: string | null;
          github_login: string | null;
          github_node_id: string | null;
          fetched_at: string | null;
          cache_expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          encrypted_token: string;
          scopes?: string | null;
          github_login?: string | null;
          github_node_id?: string | null;
          fetched_at?: string | null;
          cache_expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          encrypted_token?: string;
          scopes?: string | null;
          github_login?: string | null;
          github_node_id?: string | null;
          fetched_at?: string | null;
          cache_expires_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      linkedin_uploads: {
        Row: {
          id: string;
          user_id: string;
          storage_path: string;
          parse_state: string;
          parsed_json: Json | null;
          confidence: number | null;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          storage_path: string;
          parse_state: string;
          parsed_json?: Json | null;
          confidence?: number | null;
          expires_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          storage_path?: string;
          parse_state?: string;
          parsed_json?: Json | null;
          confidence?: number | null;
          expires_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "linkedin_uploads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      resume_picks: {
        Row: {
          id: string;
          user_id: string;
          credential_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          credential_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          credential_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resume_picks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resume_picks_credential_id_fkey";
            columns: ["credential_id"];
            isOneToOne: false;
            referencedRelation: "credentials";
            referencedColumns: ["id"];
          },
        ];
      };
      applications: {
        Row: {
          id: string;
          user_id: string;
          job_id: string | null;
          generation_id: string | null;
          company: string;
          role: string;
          status: ApplicationStatus;
          applied_on: string | null;
          next_action_on: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id?: string | null;
          generation_id?: string | null;
          company: string;
          role: string;
          status?: ApplicationStatus;
          applied_on?: string | null;
          next_action_on?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          job_id?: string | null;
          generation_id?: string | null;
          company?: string;
          role?: string;
          status?: ApplicationStatus;
          applied_on?: string | null;
          next_action_on?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      cover_letters: {
        Row: {
          id: string;
          user_id: string;
          generation_id: string;
          company: string;
          role: string;
          draft: Json;
          unresolved_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          generation_id: string;
          company: string;
          role: string;
          draft: Json;
          unresolved_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          generation_id?: string;
          company?: string;
          role?: string;
          draft?: Json;
          unresolved_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
