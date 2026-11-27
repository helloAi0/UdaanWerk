import { Briefcase } from "lucide-react";
import { EMPTY_STATES } from "@/lib/app-content";
import { EmptyState } from "@/components/app/EmptyState";

export default function ApplicationsPage() {
  const copy = EMPTY_STATES.applications;

  return (
    <section aria-labelledby="applications-heading" className="space-y-6">
      <h1
        id="applications-heading"
        className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
      >
        {copy.pageTitle}
      </h1>

      <EmptyState
        icon={<Briefcase className="h-6 w-6" />}
        headline={copy.headline}
        description={copy.description}
        ctaLabel={copy.ctaLabel}
        ctaHref={copy.ctaHref}
      />
    </section>
  );
}
