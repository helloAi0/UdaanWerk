import type { JSONResume } from "@/lib/assembler/types";
import {
  ProfileSynthesizerOutputSchema,
  type EvidenceRef,
  type JobSignalOutput,
  type ProfileSynthesizerOutput,
} from "./schemas";

export interface SourceInventory {
  sourceIdsByKind: {
    github?: string;
    linkedin_pdf?: string;
  };
  credentialIds: string[];
  achievementIds: string[];
}

function overlapScore(text: string, keywords: string[]): number {
  if (keywords.length === 0) return 0;
  const lower = text.toLowerCase();
  let hits = 0;
  for (const kw of keywords) {
    if (lower.includes(kw.toLowerCase())) hits += 1;
  }
  return Math.min(1, hits / Math.max(1, Math.min(keywords.length, 6)));
}

/**
 * Pure deterministic synthesizer over existing user data.
 * Enforces "store 100, show 5" for credentials and attaches resolvable
 * EvidenceRefs to every selected item and skill.
 */
export function synthesizeProfile(
  masterProfile: JSONResume,
  jobSignals: JobSignalOutput,
  inventory: SourceInventory,
  preferredCredentialIds?: string[]
): ProfileSynthesizerOutput {
  const linkedinSourceId = inventory.sourceIdsByKind.linkedin_pdf ?? "master:work";
  const githubSourceId = inventory.sourceIdsByKind.github ?? "master:projects";

  const workHistory = masterProfile.work.map((w, idx) => ({
    sourceId: linkedinSourceId,
    company: w.name,
    position: w.position,
    startDate: w.startDate,
    endDate: w.endDate,
    summary: w.summary || `${w.position} at ${w.name}`,
    _locatorIndex: idx,
  }));

  const education = masterProfile.education.map((e) => ({
    institution: e.institution,
    studyType: e.studyType,
    area: e.area,
    startDate: e.startDate,
    endDate: e.endDate,
    score: e.score || undefined,
  }));

  const selectedProjects = masterProfile.projects
    .map((p) => ({
      sourceId: githubSourceId,
      name: p.name,
      description: p.description || p.name,
      url: p.url,
      keywords: p.keywords,
      score: overlapScore(`${p.name} ${p.description} ${p.keywords.join(" ")}`, jobSignals.keywords),
    }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 4)
    .map((item) => ({
      sourceId: item.sourceId,
      name: item.name,
      description: item.description,
      url: item.url,
      keywords: item.keywords,
    }));

  // Enforce "store 100, show 5"
  const preferredSet = new Set(preferredCredentialIds ?? []);
  const availableCredIds = new Set(inventory.credentialIds);
  const selectedCredentials = masterProfile.certificates
    .map((c, idx) => {
      const id = inventory.credentialIds[idx] ?? `cred-${idx}`;
      return {
        id,
        name: c.name,
        issuer: c.issuer,
        date: c.date,
        url: c.url,
        verificationStatus: "verified" as const,
        priority: preferredSet.has(id) ? 2 : availableCredIds.has(id) ? 1 : 0,
      };
    })
    .sort((a, b) => b.priority - a.priority || b.date.localeCompare(a.date))
    .slice(0, 5)
    .map((item) => ({
      id: item.id,
      name: item.name,
      issuer: item.issuer,
      date: item.date,
      url: item.url,
      verificationStatus: item.verificationStatus,
    }));

  const rankedAchievements = masterProfile.awards
    .map((a, idx) => ({
      id: inventory.achievementIds[idx] ?? `ach-${idx}`,
      summary: a.summary || a.title,
      date: a.date,
      relevanceScore: overlapScore(a.summary || a.title, jobSignals.keywords),
    }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore || b.date.localeCompare(a.date))
    .slice(0, 6);

  // Build deterministic skillMap with evidence references
  const skillMap: Record<string, EvidenceRef[]> = {};
  for (const kw of jobSignals.keywords) {
    const refs: EvidenceRef[] = [];
    for (const p of selectedProjects) {
      const text = `${p.name} ${p.description} ${p.keywords.join(" ")}`.toLowerCase();
      if (text.includes(kw.toLowerCase())) {
        refs.push({
          sourceId: p.sourceId,
          kind: "github",
          locator: `project:${p.name}`,
        });
      }
    }
    for (const a of rankedAchievements) {
      if (a.summary.toLowerCase().includes(kw.toLowerCase())) {
        refs.push({
          sourceId: a.id,
          kind: "achievement",
          locator: `achievement:${a.id}`,
        });
      }
    }
    for (const w of workHistory) {
      const text = `${w.position} ${w.summary}`.toLowerCase();
      if (text.includes(kw.toLowerCase())) {
        refs.push({
          sourceId: w.sourceId,
          kind: "linkedin_pdf",
          locator: `work:${w._locatorIndex}`,
        });
      }
    }
    if (refs.length > 0) {
      skillMap[kw] = refs;
    }
  }

  return ProfileSynthesizerOutputSchema.parse({
    basics: {
      name: masterProfile.basics.name,
      label: masterProfile.basics.label,
      email: masterProfile.basics.email,
      location: masterProfile.basics.location?.city || undefined,
      summary: masterProfile.basics.summary,
    },
    workHistory: workHistory.map((w) => ({
      sourceId: w.sourceId,
      company: w.company,
      position: w.position,
      startDate: w.startDate,
      endDate: w.endDate,
      summary: w.summary,
    })),
    education,
    selectedProjects,
    selectedCredentials,
    rankedAchievements,
    skillMap,
  });
}
