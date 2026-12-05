import Link from "next/link";
import { Award, BookOpen, Github, Shield } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Section } from "@/components/ui/Section";
import { Reveal } from "@/components/ui/Reveal";
import { CompletenessBar } from "./_components/CompletenessBar";
import { SectionCard } from "./_components/SectionCard";
import { PROFILE_HUB_COPY } from "@/lib/copy/profile";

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
      title: PROFILE_HUB_COPY.cards.github.title,
      description: PROFILE_HUB_COPY.cards.github.description,
      href: "/profile/github",
      connected: hasGithub,
      connectedLabel:
        sources.find((s) => s.kind === "github")?.label ??
        PROFILE_HUB_COPY.cards.github.fallbackConnectedLabel,
    },
    {
      id: "linkedin",
      icon: <BookOpen className="h-5 w-5" />,
      title: PROFILE_HUB_COPY.cards.linkedin.title,
      description: PROFILE_HUB_COPY.cards.linkedin.description,
      href: "/profile/linkedin",
      connected: hasLinkedIn,
      connectedLabel:
        sources.find((s) => s.kind === "linkedin_pdf")?.label ??
        PROFILE_HUB_COPY.cards.linkedin.fallbackConnectedLabel,
    },
    {
      id: "credentials",
      icon: <Shield className="h-5 w-5" />,
      title: PROFILE_HUB_COPY.cards.credentials.title,
      description: PROFILE_HUB_COPY.cards.credentials.description,
      href: "/profile/credentials",
      connected: hasCredentials,
      connectedLabel: PROFILE_HUB_COPY.cards.credentials.countLabel(
        credentialsRes.count ?? 0
      ),
    },
    {
      id: "journal",
      icon: <Award className="h-5 w-5" />,
      title: PROFILE_HUB_COPY.cards.journal.title,
      description: PROFILE_HUB_COPY.cards.journal.description,
      href: "/profile/journal",
      connected: hasAchievements,
      connectedLabel: PROFILE_HUB_COPY.cards.journal.countLabel(
        achievementsRes.count ?? 0
      ),
    },
  ];

  return (
    <Section id="profile" labelledBy="profile-heading" className="!py-0">
      <Reveal>
        <h1
          id="profile-heading"
          className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-ink md:text-[32px]"
        >
          {PROFILE_HUB_COPY.heading}
        </h1>
        <p className="mt-1 text-base text-muted">
          {PROFILE_HUB_COPY.subheading}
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
