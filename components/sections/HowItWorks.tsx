import { HOW_IT_WORKS_CONTENT } from "@/lib/content";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

export function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      labelledBy="how-it-works-heading"
      className="bg-surface-alt/60 border-y border-border"
    >
      <Reveal>
        <div className="max-w-[640px]">
          <p className="text-sm font-semibold tracking-wide text-brand uppercase">
            {HOW_IT_WORKS_CONTENT.eyebrow}
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 text-[32px] leading-[1.12] font-bold tracking-[-0.02em] text-ink md:text-[44px]"
          >
            {HOW_IT_WORKS_CONTENT.heading}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted md:text-[20px]">
            {HOW_IT_WORKS_CONTENT.subheading}
          </p>
        </div>
      </Reveal>

      <div className="relative mt-14">
        <div
          aria-hidden="true"
          className="absolute top-8 right-[16%] left-[16%] hidden border-t-2 border-dashed border-border md:block"
        />

        <ol className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
          {HOW_IT_WORKS_CONTENT.steps.map((step, index) => (
            <li key={step.number} className="relative">
              <Reveal delay={index * 0.06}>
                <div className="flex flex-col">
                  <div className="relative z-10 inline-flex w-fit items-center gap-3 bg-surface-alt pr-3">
                    <span
                      className="font-[family-name:var(--font-display)] text-[44px] leading-none font-bold tracking-[-0.03em] text-transparent md:text-[52px]"
                      style={{
                        WebkitTextStroke: "1.5px var(--color-brand)",
                      }}
                    >
                      {step.number}
                    </span>
                    <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
                      {step.meta}
                    </span>
                  </div>

                  <h3 className="mt-5 text-[22px] font-bold leading-[1.15] tracking-[-0.02em] text-ink md:text-[28px]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-base leading-relaxed text-muted">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
