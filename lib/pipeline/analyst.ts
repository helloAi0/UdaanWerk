import {
  JobSignalInputSchema,
  JobSignalOutputSchema,
  type JobSignalOutput,
  type RoleFamily,
} from "./schemas";

const SKILL_DICTIONARY = [
  "typescript",
  "javascript",
  "react",
  "next.js",
  "node.js",
  "go",
  "golang",
  "python",
  "java",
  "rust",
  "postgres",
  "postgresql",
  "redis",
  "kafka",
  "kubernetes",
  "docker",
  "terraform",
  "aws",
  "gcp",
  "azure",
  "graphql",
  "rest",
  "grpc",
  "sql",
  "nosql",
  "opentelemetry",
  "ci/cd",
  "tailwind",
  "playwright",
  "vitest",
  "jest",
  "pytorch",
  "tensorflow",
  "dbt",
  "swift",
  "kotlin",
  "oauth2",
  "oidc",
] as const;

const ROLE_PATTERNS: Array<{ family: RoleFamily; terms: RegExp }> = [
  { family: "security_engineering", terms: /\b(security|appsec|infosec|iam|oauth|zero trust|threat)\b/i },
  { family: "devops_sre", terms: /\b(sre|devops|platform engineer|kubernetes|terraform|ci\/cd)\b/i },
  { family: "data_ml", terms: /\b(machine learning|ml engineer|data engineer|pytorch|llm|rag|dbt)\b/i },
  { family: "mobile_engineering", terms: /\b(ios|android|swiftui|jetpack compose|react native|mobile)\b/i },
  { family: "product_management", terms: /\b(product manager|product management|roadmap|prd|retention)\b/i },
  { family: "frontend_engineering", terms: /\b(frontend|front-end|ui engineer|react|css|accessibility)\b/i },
  { family: "fullstack_engineering", terms: /\b(full[\s-]?stack)\b/i },
  { family: "backend_engineering", terms: /\b(backend|back-end|distributed systems|microservices|api)\b/i },
];

function inferRoleFamily(text: string): RoleFamily {
  for (const entry of ROLE_PATTERNS) {
    if (entry.terms.test(text)) return entry.family;
  }
  return "backend_engineering";
}

function inferSeniority(text: string): JobSignalOutput["seniority"] {
  if (/\b(intern|internship)\b/i.test(text)) return "intern";
  if (/\b(staff|principal)\b/i.test(text)) return "staff";
  if (/\b(lead|tech lead|engineering manager)\b/i.test(text)) return "lead";
  if (/\b(senior|sr\.?)\b/i.test(text)) return "senior";
  if (/\b(junior|entry[\s-]?level|associate|new grad)\b/i.test(text)) return "junior";
  return "mid";
}

function extractTitle(lines: string[]): string {
  for (const raw of lines.slice(0, 6)) {
    const line = raw.trim();
    if (line.length >= 4 && line.length <= 90 && !/^about\b|^overview\b/i.test(line)) {
      return line.replace(/^(role|position|title)\s*:\s*/i, "");
    }
  }
  return "Software Engineer";
}

/**
 * Deterministic pre-pass: extracts keywords by dictionary & frequency,
 * responsibilities by bullet/section heuristics, and red flags without any LLM.
 */
export function deterministicJobPrePass(jdText: string): JobSignalOutput {
  const normalized = jdText.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n").map((l) => l.trim()).filter(Boolean);
  const lower = normalized.toLowerCase();

  const title = extractTitle(lines);
  const roleFamily = inferRoleFamily(`${title}\n${normalized}`);
  const seniority = inferSeniority(`${title}\n${normalized}`);

  const foundSkills: Array<{ skill: string; count: number; inMustHave: boolean }> = [];
  const niceSectionIdx = lower.search(/\b(nice to have|preferred|bonus|plus)\b/);

  for (const skill of SKILL_DICTIONARY) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "gi");
    const matches = [...normalized.matchAll(regex)];
    if (matches.length > 0) {
      const firstIndex = matches[0]!.index ?? 0;
      const inMustHave = niceSectionIdx === -1 || firstIndex < niceSectionIdx;
      foundSkills.push({ skill, count: matches.length, inMustHave });
    }
  }

  foundSkills.sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill));

  const mustHaveSkills = foundSkills.filter((s) => s.inMustHave).map((s) => s.skill);
  const niceToHave = foundSkills.filter((s) => !s.inMustHave).map((s) => s.skill);
  const keywords = foundSkills.map((s) => s.skill);

  const responsibilities = lines
    .filter((l) => /^[-*•]/.test(l))
    .map((l) => l.replace(/^[-*•]\s*/, "").trim())
    .filter((l) => l.length >= 15)
    .slice(0, 8);

  const redFlags: string[] = [];
  if (/\b(ninja|rockstar|10x)\b/i.test(normalized)) {
    redFlags.push("Uses buzzword role framing (ninja/rockstar/10x)");
  }
  if (/\b(fast-paced environment|wear many hats)\b/i.test(normalized)) {
    redFlags.push("Broad scope / ambiguous role boundaries");
  }

  return JobSignalOutputSchema.parse({
    title,
    roleFamily,
    seniority,
    mustHaveSkills,
    niceToHave,
    keywords,
    responsibilities,
    redFlags,
  });
}

export async function runJobSignalAnalyst(
  jdText: string,
  locale = "en-US",
  classifyFn?: (prePass: JobSignalOutput, jdText: string) => Promise<JobSignalOutput>
): Promise<JobSignalOutput> {
  const parsedInput = JobSignalInputSchema.parse({ jdText, locale });
  const deterministic = deterministicJobPrePass(parsedInput.jdText);

  if (!classifyFn) {
    return deterministic;
  }

  const refined = await classifyFn(deterministic, parsedInput.jdText);
  return JobSignalOutputSchema.parse(refined);
}
