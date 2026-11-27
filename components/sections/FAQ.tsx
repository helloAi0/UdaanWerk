import { FAQ_CONTENT } from "@/lib/content";
import { Accordion } from "@/components/ui/Accordion";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

export function FAQ() {
  return (
    <Section
      id="faq"
      labelledBy="faq-heading"
      className="border-t border-border bg-surface-alt/50"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <Reveal>
            <p className="text-sm font-semibold tracking-wide text-brand uppercase">
              {FAQ_CONTENT.eyebrow}
            </p>
            <h2
              id="faq-heading"
              className="mt-3 text-[32px] leading-[1.12] font-bold tracking-[-0.02em] text-ink md:text-[44px]"
            >
              {FAQ_CONTENT.heading}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted md:text-[20px]">
              {FAQ_CONTENT.subheading}
            </p>
          </Reveal>
        </div>

        <div className="lg:col-span-7">
          <Reveal delay={0.08}>
            <Accordion items={FAQ_CONTENT.items} />
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
