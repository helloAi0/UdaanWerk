export type AppNavId =
  | "dashboard"
  | "profile"
  | "generate"
  | "applications"
  | "settings";

export const APP_NAV_ITEMS: ReadonlyArray<{
  id: AppNavId;
  label: string;
  href: `/${string}`;
}> = [
  { id: "dashboard", label: "Dashboard", href: "/dashboard" },
  { id: "profile", label: "Profile", href: "/profile" },
  { id: "generate", label: "Generate", href: "/generate" },
  { id: "applications", label: "Applications", href: "/applications" },
  { id: "settings", label: "Settings", href: "/settings" },
];

export const APP_SHELL_CONTENT = {
  brandName: "UdaanWerk",
  skipToContent: "Skip to main content",
  sidebarLabel: "Application navigation",
  openMenuLabel: "Open navigation menu",
  closeMenuLabel: "Close navigation menu",
  mobileSheetLabel: "Navigation menu",
  userMenuLabel: "Account menu",
  signOutLabel: "Sign out",
  fallbackUserLabel: "Signed-in account",
} as const;

export const SIGN_IN_CONTENT = {
  brandName: "UdaanWerk",
  backHomeLabel: "Back to home",
  heading: "Sign in to UdaanWerk",
  subheading:
    "Use your email for a passwordless magic link or continue with GitHub.",
  emailLabel: "Work or personal email",
  emailPlaceholder: "you@example.com",
  magicLinkButton: "Send magic link",
  magicLinkPending: "Sending link...",
  magicLinkSentTitle: "Check your inbox",
  magicLinkSentBody:
    "We sent a sign-in link to your email. Open it on this device to continue.",
  dividerLabel: "or",
  githubButton: "Continue with GitHub",
  githubPending: "Connecting to GitHub...",
  errorFallback: "Unable to sign in right now. Please try again.",
  legalNote:
    "Your proof of work stays private. No model training on your career data.",
} as const;

export const ONBOARDING_CONTENT = {
  stepBadge: "Step 1 of 3 · Profile setup",
  heading: "Welcome to UdaanWerk",
  subheading:
    "Onboarding setup is staged for the next milestone. Your account and master profile are provisioned and ready.",
  statusTitle: "What is ready now",
  statusItems: [
    "Authenticated Supabase session with Row Level Security enabled",
    "Empty JSON Resume master profile initialized for your account",
    "Isolated credential vault, sources, and generation history tables",
  ],
  nextMilestoneNote:
    "Profile ingestion (GitHub, LinkedIn PDF, credentials) and onboarding completion will be enabled in Milestone 2.",
  signOutLabel: "Sign out",
} as const;

export const EMPTY_STATES = {
  dashboard: {
    pageTitle: "Dashboard",
    headline: "Your career command center is ready",
    description:
      "Connect your first proof-of-work source to unlock ATS readiness tracking.",
    ctaLabel: "Go to Profile",
    ctaHref: "/profile",
  },
  profile: {
    pageTitle: "Profile",
    headline: "No proof of work connected yet",
    description:
      "Import GitHub repositories, LinkedIn PDF history, or verified credentials.",
    ctaLabel: "Start onboarding",
    ctaHref: "/onboarding",
  },
  generate: {
    pageTitle: "Generate",
    headline: "No tailored resumes generated yet",
    description:
      "Paste a target job description to build a provenance-backed, ATS-ready draft.",
    ctaLabel: "Review Profile",
    ctaHref: "/profile",
  },
  applications: {
    pageTitle: "Applications",
    headline: "No tracked applications yet",
    description:
      "Generated resumes, ATS parse scores, and exported PDFs will appear here.",
    ctaLabel: "Go to Generate",
    ctaHref: "/generate",
  },
  settings: {
    pageTitle: "Settings",
    headline: "No API keys or preferences configured",
    description:
      "Manage regional hiring defaults and bring-your-own-AI-key settings here.",
    ctaLabel: "Back to Dashboard",
    ctaHref: "/dashboard",
  },
} as const;

export const SETTINGS_PRIVACY_CARD = {
  heading: "Data & privacy",
  badge: "Read-only summary",
  description:
    "UdaanWerk isolates your profile, sources, credentials, and generated drafts with database-level Row Level Security. Detailed BYOK key management and data export controls will appear here in a future milestone.",
  bullets: [
    "All user-owned tables enforce auth.uid() isolation on every query.",
    "Encrypted API keys are restricted to server-only service-role access.",
    "No resume text, employer names, or user IDs are ever logged to analytics.",
  ],
} as const;
