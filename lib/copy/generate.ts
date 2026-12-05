export const GENERATE_COPY = {
  pageTitle: "Generate Tailored Resume",
  pageSubtitle:
    "Paste a job description. Every bullet is grounded in your verified proof of work.",
  form: {
    jdLabel: "Job description",
    jdPlaceholder: "Paste the full job description (minimum 40 characters)…",
    templateLabel: "Template",
    regionLabel: "Region mode",
    generateButton: "Generate resume",
    generatingButton: "Generating…",
    templates: [
      { id: "plain_ats", label: "Plain ATS (Single-column)" },
      { id: "compact_one_page", label: "Compact One-Page" },
      { id: "modern_indigo", label: "Modern Indigo" },
      { id: "india_corporate", label: "India Corporate" },
    ],
    regions: [
      { id: "us_uk", label: "US / UK" },
      { id: "india_corporate", label: "India Corporate" },
      { id: "india_campus", label: "India Campus" },
      { id: "eu", label: "EU Standard" },
    ],
  },
  progress: {
    heading: "Pipeline progress",
    stages: {
      analyst: "Job Signal Analyst",
      industry: "Industry Context",
      synthesizer: "Profile Synthesizer",
      writing: "Resume Writer",
      auditing: "ATS & Provenance Auditor",
      retrying: "Retry Controller",
      complete: "Complete",
    },
  },
  result: {
    previewHeading: "Tailored resume preview",
    exportPdf: "Export PDF",
    exportDocx: "Export DOCX",
    exportBlockedNotice:
      "Export is blocked until all unresolved provenance bullets are resolved.",
    atsScoreLabel: "ATS Readiness",
    breakdownLabels: {
      sections: "Sections",
      keywords: "Keywords",
      formatting: "Formatting",
      readability: "Readability",
    },
    tabs: {
      parser: "What a parser extracted",
      keywords: "Missing keywords",
      provenance: "Provenance",
      diff: "Version diff",
    },
    parser: {
      sectionsLabel: "Detected sections",
      skillsLabel: "Extracted skills",
      warningsLabel: "Parser warnings",
      noWarnings: "No formatting warnings.",
    },
    keywords: {
      empty: "All detected job keywords are covered.",
      addCta: "Add where relevant",
      addedLabel: "Added to skills",
    },
    provenance: {
      resolvedBadge: "Verified source",
      unresolvedBadge: "Unresolved — blocks export",
      empty: "No bullets generated.",
    },
    diff: {
      noPrevious: "No previous generation found for comparison.",
      scoreDelta: (prev: number, curr: number) =>
        `Score change: ${prev} → ${curr} (${curr - prev >= 0 ? "+" : ""}${curr - prev})`,
      bulletCountDelta: (prev: number, curr: number) =>
        `Bullets: ${prev} → ${curr}`,
    },
  },
} as const;
