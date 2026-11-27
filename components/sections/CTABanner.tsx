import { CTA_BANNER_CONTENT } from "@/lib/content";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function CTABanner() {
  return (
    <section
      id="cta"
      aria-labelledby="cta-heading"
      className="relative overflow-hidden bg-ink py-24 text-surface md:py-32"
    >
      <div
        aria-hidden="true"
        className="absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[2px] h-px bg-white/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_0%,rgba(255,107,44,0.22)_0%,transparent_70%)]"
      />

      <div className="relative mx-auto max-w-[1200px] px-6 text-center md:px-10">
        <Reveal>
          <h2
            id="cta-heading"
            className="mx-auto max-w-[720px] text-[32px] leading-[1.1] font-bold tracking-[-0.02em] text-surface md:text-[44px]"
          >
            {CTA_BANNER_CONTENT.heading}
          </h2>
          <p className="mx-auto mt-5 max-w-[540px] text-lg leading-relaxed text-surface/80 md:text-[20px]">
            {CTA_BANNER_CONTENT.subheading}
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Button
              href={CTA_BANNER_CONTENT.primaryCta.href}
              variant="primary"
              size="lg"
            >
              {CTA_BANNER_CONTENT.primaryCta.label}
            </Button>
            <Button
              href={CTA_BANNER_CONTENT.secondaryCta.href}
              variant="ghostDark"
              size="lg"
            >
              {CTA_BANNER_CONTENT.secondaryCta.label}
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
