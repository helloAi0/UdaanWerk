import {
  Archive,
  BadgeCheck,
  Gauge,
  GitBranch,
  Globe,
  Sparkles,
} from "lucide-react";
import { FEATURES_CONTENT, type FeatureIconName } from "@/lib/content";
import { BentoCard } from "@/components/ui/BentoCard";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

function renderFeatureIcon(icon: FeatureIconName) {
  const props = { className: "h-5 w-5", "aria-hidden": true as const };
  switch (icon) {
    case "vault":
      return <Archive {...props} />;
    case "github":
      return <GitBranch {...props} />;
    case "gauge":
      return <Gauge {...props} />;
    case "sparkles":
      return <Sparkles {...props} />;
    case "shield":
      return <BadgeCheck {...props} />;
    case "globe":
      return <Globe {...props} />;
  }
}

export function Features() {
  return (
    <Section id="features" labelledBy="features-heading">
      <Reveal>
        <div className="max-w-[660px]">
          <p className="text-sm font-semibold tracking-wide text-brand uppercase">
            {FEATURES_CONTENT.eyebrow}
          </p>
          <h2
            id="features-heading"
            className="mt-3 text-[32px] leading-[1.12] font-bold tracking-[-0.02em] text-ink md:text-[44px]"
          >
            {FEATURES_CONTENT.heading}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted md:text-[20px]">
            {FEATURES_CONTENT.subheading}
          </p>
        </div>
      </Reveal>

      <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES_CONTENT.items.map((item, index) => (
          <Reveal
            key={item.id}
            delay={index * 0.06}
            className={item.spanTwo ? "sm:col-span-2" : "col-span-1"}
          >
            <BentoCard
              icon={renderFeatureIcon(item.icon)}
              title={item.title}
              description={item.description}
              className="h-full"
            />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
