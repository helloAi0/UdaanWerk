// Partial user: has LinkedIn data, two credentials, one achievement — no GitHub
export const PARTIAL_MASTER_DATA = {
  basics: {
    name: "Anjali Sharma",
    label: "Frontend Engineer",
    email: "anjali@example.com",
  },
  work: [
    { company: "TechCorp", position: "Frontend Engineer", startDate: "Jan 2022", endDate: "Present", summary: null },
  ],
  education: [
    { institution: "IIT Bombay", area: "Computer Science", studyType: "B.Tech", startDate: "2018", endDate: "2022", score: null },
  ],
};

export const PARTIAL_CREDENTIALS = [
  {
    id: "cred-1",
    user_id: "user-partial",
    source_id: null,
    name: "AWS Certified Solutions Architect",
    issuer: "Amazon Web Services",
    issued_on: "2023-06-15",
    expires_on: "2026-06-15",
    credential_url: "https://aws.amazon.com/verification/123",
    verification_status: "verified" as const,
    created_at: "2023-07-01T00:00:00Z",
  },
  {
    id: "cred-2",
    user_id: "user-partial",
    source_id: null,
    name: "React Certification",
    issuer: "Meta",
    issued_on: "2023-01-10",
    expires_on: null,
    credential_url: null,
    verification_status: "self_attested" as const,
    created_at: "2023-01-15T00:00:00Z",
  },
];

export const PARTIAL_ACHIEVEMENTS = [
  {
    id: "ach-1",
    user_id: "user-partial",
    occurred_on: "2023-09-01",
    raw_text: "Shipped a new design system adopted by 4 teams.",
    tags: ["frontend", "design-system"],
    evidence_source_id: null,
    created_at: "2023-09-02T00:00:00Z",
  },
];

export const PARTIAL_SOURCES = [
  {
    id: "src-li",
    user_id: "user-partial",
    kind: "linkedin_pdf" as const,
    label: "LinkedIn · Anjali Sharma",
    payload: {
      draft: {
        basics: { name: "Anjali Sharma", label: "Frontend Engineer", email: "anjali@example.com", location: null, summary: null },
        work: [{ company: "TechCorp", position: "Frontend Engineer", startDate: "Jan 2022", endDate: "Present", summary: null }],
        education: [{ institution: "IIT Bombay", area: "Computer Science", studyType: "B.Tech", startDate: "2018", endDate: "2022", gpa: null }],
        certificates: [],
      },
    },
    verified_at: "2023-10-01T00:00:00Z",
    created_at: "2023-10-01T00:00:00Z",
  },
];
