import Link from "next/link";
import { Award, BookOpen, Github, Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Section } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { CompletenessBar } from "./_components/CompletenessBar";
import { SectionCard } from "./_components/SectionCard";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [sourcesRes, credentialsRes, achievementsRes] = await Promise.all([
    supabase.from("sources").select("kind, verified_at, label").eq("user_id", user.id),
    supabase.from("credentials").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("achievements").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);

  const sources = sourcesRes.data ?? [];
  const hasGithub = sources.some((s) => s.kind === "github");
  const hasLinkedIn = sources.some((s) => s.kind === "linkedin_pdf");
  const hasCredentials = (credentialsRes.count ?? 0) > 0;
  const hasAchievements = (achievementsRes.count ?? 0) > 0;

  const completedSections = [hasGithub, hasLinkedIn, hasCredentials, hasAchievements].filter(Boolean).length;
  const completenessPercent = Math.round((completedSections / 4) * 100);

  const sectionCards = [
    {
      id: "github",
      icon: <Github className="h-5 w-5" />,
      title: "GitHub Repos",
      description: "Import public repos as draft project bullets — confirm to publish.",
      href: "/profile/github",
      connected: hasGithub,
      connectedLabel: sources.find((s) => s.kind === "github")?.label ?? "GitHub connected",
    },
    {
      id: "linkedin",
      icon: <BookOpen className="h-5 w-5" />,
      title: "LinkedIn History",
      description: "Upload your LinkedIn PDF to extract work experience and education.",
      href: "/profile/linkedin",
      connected: hasLinkedIn,
      connectedLabel: sources.find((s) => s.kind === "linkedin_pdf")?.label ?? "LinkedIn imported",
    },
    {
      id: "credentials",
      icon: <Shield className="h-5 w-5" />,
      title: "Credential Vault",
      description: "Store unlimited credentials — pick up to 5 for your resume.",
      href: "/profile/credentials",
      connected: hasCredentials,
      connectedLabel: `${credentialsRes.count ?? 0} credential${(credentialsRes.count ?? 0) !== 1 ? "s" : ""} stored`,
    },
    {
      id: "journal",
      icon: <Award className="h-5 w-5" />,
      title: "Achievement Journal",
      description: "Quick-capture wins, launches, and results for the Writer agent to cite.",
      href: "/profile/journal",
      connected: hasAchievements,
      connectedLabel: `${achievementsRes.count ?? 0} achievement${(achievementsRes.count ?? 0) !== 1 ? "s" : ""} logged`,
    },
  ];

  return (
    <Section id="profile" labelledBy="profile-heading" className="!py-0">
      <Reveal>
        <h1
          id="profile-heading"
          className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-ink md:text-[32px]"
        >
          Profile
        </h1>
        <p className="mt-1 text-base text-muted">
          Connect your proof of work. Confirm what goes in. Nothing publishes automatically.
        </p>
      </Reveal>

      <div className="mt-6">
        <CompletenessBar
          percent={completenessPercent}
          completedCount={completedSections}
          totalCount={4}
        />
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        {sectionCards.map((card, i) => (
          <Reveal key={card.id} delay={i * 0.05}>
            <Link href={card.href} className="block h-full">
              <SectionCard
                icon={card.icon}
                title={card.title}
                description={card.description}
                connected={card.connected}
                connectedLabel={card.connectedLabel}
              />
            </Link>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
