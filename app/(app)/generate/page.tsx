import { Sparkles } from "lucide-react";
import { EMPTY_STATES } from "@/lib/app-content";
import { EmptyState } from "@/components/app/EmptyState";

export default function GeneratePage() {
  const copy = EMPTY_STATES.generate;

  return (
    <section aria-labelledby="generate-heading" className="space-y-6">
      <h1
        id="generate-heading"
        className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
      >
        {copy.pageTitle}
      </h1>

      <EmptyState
        icon={<Sparkles className="h-6 w-6" />}
        headline={copy.headline}
        description={copy.description}
        ctaLabel={copy.ctaLabel}
        ctaHref={copy.ctaHref}
      />
    </section>
  );
}
