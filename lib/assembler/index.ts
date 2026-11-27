import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { JSONResume, JSONResumeCertificate, JSONResumeProject, JSONResumeWork, JSONResumeEducation } from "./types";
import type { GithubSourcePayload, ProjectDraft } from "@/lib/github/transform";
import type { LinkedInDraft } from "@/lib/linkedin/transform";
import type { Json } from "@/lib/supabase/database.types";

function safeString(val: Json | undefined | null): string {
  if (typeof val === "string") return val;
  return "";
}

function safeDate(val: Json | undefined | null): string {
  if (typeof val === "string") return val;
  return "";
}

function safeRecord(val: Json | undefined | null): Record<string, Json> {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, Json>;
  }
  return {};
}

function safeArray(val: Json | undefined | null): Json[] {
  if (Array.isArray(val)) return val;
  return [];
}

export async function assembleMasterProfile(userId: string): Promise<JSONResume> {
  const admin = createAdminClient();

  const [
    masterResult,
    credentialsResult,
    achievementsResult,
    sourcesResult,
  ] = await Promise.all([
    admin
      .from("master_profiles")
      .select("data, version, updated_at")
      .eq("user_id", userId)
      .maybeSingle(),
    admin
      .from("credentials")
      .select("*")
      .eq("user_id", userId)
      .in("verification_status", ["self_attested", "verified"])
      .order("issued_on", { ascending: false }),
    admin
      .from("achievements")
      .select("*")
      .eq("user_id", userId)
      .order("occurred_on", { ascending: false }),
    admin
      .from("sources")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  const masterData = safeRecord(masterResult.data?.data ?? null);
  const credentials = credentialsResult.data ?? [];
  const achievements = achievementsResult.data ?? [];
  const sources = sourcesResult.data ?? [];

  // Extract basics from master_profiles.data
  const basicsRaw = safeRecord(masterData["basics"] ?? null);
  const basics: JSONResume["basics"] = {
    name: safeString(basicsRaw["name"]),
    label: safeString(basicsRaw["label"]),
    email: safeString(basicsRaw["email"]),
    phone: safeString(basicsRaw["phone"]),
    url: safeString(basicsRaw["url"]),
    summary: safeString(basicsRaw["summary"]),
    profiles: [],
  };

  // Extract work from LinkedIn source (confirmed entries only)
  const linkedinSource = sources.find((s) => s.kind === "linkedin_pdf");
  const linkedinPayload = safeRecord(linkedinSource?.payload ?? null);
  const linkedinDraft = safeRecord(linkedinPayload["draft"] ?? null) as unknown as Partial<LinkedInDraft> | null;

  const work: JSONResumeWork[] = safeArray(linkedinDraft?.work ?? masterData["work"] ?? null).map(
    (w) => {
      const entry = safeRecord(w as Json);
      return {
        name: safeString(entry["company"] ?? entry["name"]),
        position: safeString(entry["position"]),
        url: safeString(entry["url"]),
        startDate: safeDate(entry["startDate"] ?? entry["start_date"]),
        endDate: safeDate(entry["endDate"] ?? entry["end_date"]),
        summary: safeString(entry["summary"]),
        highlights: safeArray(entry["highlights"]).map((h) => safeString(h as Json)),
      };
    }
  );

  // Extract education
  const education: JSONResumeEducation[] = safeArray(linkedinDraft?.education ?? masterData["education"] ?? null).map(
    (e) => {
      const entry = safeRecord(e as Json);
      return {
        institution: safeString(entry["institution"] ?? entry["school"]),
        url: safeString(entry["url"]),
        area: safeString(entry["area"] ?? entry["field"]),
        studyType: safeString(entry["studyType"] ?? entry["degree"]),
        startDate: safeDate(entry["startDate"] ?? entry["start_date"]),
        endDate: safeDate(entry["endDate"] ?? entry["end_date"]),
        score: safeString(entry["score"] ?? entry["gpa"]),
        courses: safeArray(entry["courses"]).map((c) => safeString(c as Json)),
      };
    }
  );

  // Build certificates from credentials table (self_attested + verified)
  const certificates: JSONResumeCertificate[] = credentials.map((c) => ({
    name: c.name,
    date: c.issued_on ?? "",
    issuer: c.issuer ?? "",
    url: c.credential_url ?? "",
  }));

  // Build projects from GitHub source (confirmed drafts only)
  const githubSource = sources.find((s) => s.kind === "github");
  const githubPayload = safeRecord(githubSource?.payload ?? null) as unknown as Partial<GithubSourcePayload> | null;
  const confirmedProjects: JSONResumeProject[] = (githubPayload?.project_drafts ?? [])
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

  // Build awards from achievements
  const awards: JSONResume["awards"] = achievements.map((a) => ({
    title: a.raw_text.slice(0, 80),
    date: a.occurred_on ?? "",
    awarder: "",
    summary: a.raw_text,
  }));

  const updatedAt = masterResult.data?.updated_at ?? new Date().toISOString();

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
      lastModified: updatedAt,
      udaanwerk: {
        assembledAt: new Date().toISOString(),
        schemaVersion: masterResult.data?.version ?? 1,
      },
    },
  };
}
