export const PROFILE_HUB_COPY = {
  heading: "Profile",
  subheading:
    "Connect your proof of work. Confirm what goes in. Nothing publishes automatically.",
  completeness: {
    regionLabel: "Profile completeness",
    title: "Profile completeness",
    sectionsRatio: (completed: number, total: number) =>
      `${completed} / ${total} sections`,
    percentAria: (percent: number) => `${percent}% complete`,
    incompleteHint:
      "Connect all four sources to build a complete, verified profile.",
    completeHint: "Your profile is fully connected. Ready to generate.",
  },
  cards: {
    github: {
      title: "GitHub Repos",
      description:
        "Import public repos as draft project bullets — confirm to publish.",
      fallbackConnectedLabel: "GitHub connected",
    },
    linkedin: {
      title: "LinkedIn History",
      description:
        "Upload your LinkedIn PDF to extract work experience and education.",
      fallbackConnectedLabel: "LinkedIn imported",
    },
    credentials: {
      title: "Credential Vault",
      description: "Store unlimited credentials — pick up to 5 for your resume.",
      countLabel: (count: number) =>
        `${count} credential${count !== 1 ? "s" : ""} stored`,
    },
    journal: {
      title: "Achievement Journal",
      description:
        "Quick-capture wins, launches, and results for the Writer agent to cite.",
      countLabel: (count: number) =>
        `${count} achievement${count !== 1 ? "s" : ""} logged`,
    },
  },
} as const;

export const PROVENANCE_CHIP_COPY = {
  verifiedAria: "Verified",
  kindLabels: {
    github: "GitHub",
    linkedin_pdf: "LinkedIn",
    credential: "Credential",
    achievement: "Achievement",
    manual: "Manual",
  },
} as const;

export const GITHUB_PROFILE_COPY = {
  backToProfile: "Profile",
  heading: "GitHub",
  subheading:
    "Import your repos as draft project bullets. Review each one before it reaches your resume.",
  resyncButton: "Resync",
  errorBanner: "GitHub connection failed. Please try again.",
  syncedBanner: "GitHub synced successfully.",
  reviewDraftsHeading: (count: number) => `Review drafts (${count})`,
  confirmedProjectsHeading: (count: number) =>
    `Confirmed projects (${count})`,
  emptyRepos: "No repositories found in your account.",
  connect: {
    heading: "Connect GitHub",
    description:
      "Grant read-only access to your public repos. We fetch code, READMEs, and topics — no writes, no clones.",
    buttonLabel: "Connect GitHub",
  },
  repoCard: {
    articleAria: (name: string) => `Repository: ${name}`,
    forkBadge: "Fork",
    confirmedBadge: "Confirmed",
    dismissAria: (name: string) => `Dismiss ${name}`,
    confirmAria: (name: string) => `Confirm ${name}`,
    confirmButton: "Confirm",
  },
} as const;

export const LINKEDIN_PROFILE_COPY = {
  backToProfile: "Profile",
  heading: "LinkedIn History",
  subheading:
    "Upload your LinkedIn PDF export. We extract experience, education, and certifications for your review — nothing is saved until you confirm.",
  retentionNotice:
    "Uploaded PDFs are stored securely and automatically deleted after 30 days.",
  pendingTitle: "A parsed upload is waiting for your review.",
  confidenceLabel: (percent: number) => `Confidence: ${percent}%`,
  reviewCta: "Review and confirm →",
  dropzone: {
    alreadyConnectedNotice:
      "You already have LinkedIn data imported. Uploading a new PDF will replace it after you confirm.",
    regionAria: "PDF upload area",
    fileInputAria: "Upload LinkedIn PDF",
    onlyPdfError: "Only PDF files are accepted.",
    uploadFailedError: "Upload failed.",
    uploadingLabel: "Uploading and parsing…",
    idleLabel: "Drop your LinkedIn PDF here",
    browseHint: "or click to browse",
    constraintsHint: "PDF only · max 10 MB",
    howToTitle: "How to export from LinkedIn",
    howToSteps: [
      "Go to your LinkedIn profile → More → Save to PDF",
      "LinkedIn emails you a download link within a few minutes",
      "Upload that PDF here",
    ],
    buttonUploading: "Uploading…",
    buttonIdle: "Upload PDF",
  },
  review: {
    backLabel: "Back to LinkedIn",
    heading: "Review your LinkedIn import",
    subheading:
      "Edit any fields before confirming. Nothing is saved to your profile until you click Confirm.",
    expiresNotice: (formattedDate: string) =>
      `PDF stored until ${formattedDate}, then auto-deleted.`,
    lowConfidencePrefix: (percent: number) =>
      `Low parse confidence (${percent}%).`,
    lowConfidenceBody:
      "We had trouble reading this PDF. Please verify and correct all fields before confirming.",
    nameRequiredError: "Name is required.",
    saveFailedError: "Save failed.",
    basicLegend: "Basic information",
    fields: {
      name: "Full name *",
      label: "Headline / Title",
      email: "Email",
      location: "Location",
      summary: "Summary",
    },
    workLegend: (count: number) => `Work experience (${count} entries)`,
    presentLabel: "Present",
    educationLegend: (count: number) => `Education (${count} entries)`,
    certificationsLegend: (count: number) => `Certifications (${count})`,
    submitSaving: "Saving…",
    submitIdle: "Confirm and save to profile",
    cancelButton: "Cancel",
  },
} as const;

export const CREDENTIALS_PROFILE_COPY = {
  backToProfile: "Profile",
  heading: "Credential Vault",
  subheadingBeforeStrong: "Store all your credentials. Flag up to 5 as ",
  subheadingStrong: "Resume picks",
  subheadingAfterStrong: " — those appear on your generated resume.",
  addButton: "Add credential",
  picksHeading: (count: number) => `Resume picks (${count}/5)`,
  allHeading: (count: number) => `All credentials (${count})`,
  emptyTitle: "No credentials yet.",
  emptySubtitle: "Add your first certificate, licence, or badge.",
  card: {
    badges: {
      verified: "Verified",
      self_attested: "Self-attested",
      unverified: "Unverified",
    },
    resumePickBadge: "Resume pick",
    issuedPrefix: "Issued",
    expiresPrefix: "Expires",
    verifyButton: "Verify",
    removePickAria: "Remove from resume picks",
    addPickAria: "Add to resume picks",
    maxPicksTitle: "Max 5 picks reached",
    unpickButton: "Unpick",
    pickButton: "Pick",
    deleteAria: (name: string) => `Delete ${name}`,
    deleteConfirm: (name: string) =>
      `Delete "${name}"? This cannot be undone.`,
    pickUpdateFailed: "Failed to update pick.",
  },
  form: {
    editTitle: "Edit credential",
    addTitle: "Add credential",
    closeAria: "Close dialog",
    saveFailedError: "Save failed.",
    fields: {
      name: "Name *",
      issuer: "Issuer",
      issuedOn: "Issued on",
      expiresOn: "Expires on",
      credentialUrl: "Credential URL",
      credentialUrlPlaceholder: "https://www.credly.com/badges/…",
      attestation: "Attestation",
      unverifiedOption: "Unverified",
      selfAttestedOption: "Self-attested",
    },
    submitSaving: "Saving…",
    submitIdle: "Save credential",
    cancelButton: "Cancel",
  },
} as const;

export const JOURNAL_PROFILE_COPY = {
  backToProfile: "Profile",
  heading: "Achievement Journal",
  subheadingBeforeKey: "Fast-capture wins, launches, and results. Press ",
  shortcutKey: "N",
  subheadingAfterKey: " anywhere on this page to open the composer.",
  emptyTitle: "Nothing logged yet.",
  emptySubtitle:
    "Add your first achievement above. Speed is the goal — one sentence is enough.",
  composer: {
    formAria: "Add achievement",
    dateAria: "Achievement date",
    textPlaceholder:
      "What did you ship, fix, or achieve? One or two sentences.",
    textAria: "Achievement description",
    tagsPlaceholder: "Tags (comma-separated, optional)",
    tagsAria: "Tags",
    addButton: "Add",
    tipBeforeKey: "Tip: ",
    tipKey: "Ctrl+Enter",
    tipAfterKey: " to submit",
    justAddedAria: "Just added",
    savingSuffix: "(saving…)",
  },
  group: {
    deleteConfirm: "Delete this achievement? This cannot be undone.",
    deleteAria: "Delete achievement",
  },
} as const;
