import { Star } from "lucide-react";
import { TESTIMONIALS_CONTENT } from "@/lib/content";
import { Reveal } from "@/components/ui/Reveal";
import { Section } from "@/components/ui/Section";

export function Testimonials() {
  return (
    <Section id="testimonials" labelledBy="testimonials-heading">
      <Reveal>
        <div className="max-w-[640px]">
          <p className="text-sm font-semibold tracking-wide text-brand uppercase">
            {TESTIMONIALS_CONTENT.eyebrow}
          </p>
          <h2
            id="testimonials-heading"
            className="mt-3 text-[32px] leading-[1.12] font-bold tracking-[-0.02em] text-ink md:text-[44px]"
          >
            {TESTIMONIALS_CONTENT.heading}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted md:text-[20px]">
            {TESTIMONIALS_CONTENT.subheading}
          </p>
        </div>
      </Reveal>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
        {TESTIMONIALS_CONTENT.items.map((item, index) => (
          <Reveal key={item.name} delay={index * 0.06} className="h-full">
            <article className="flex h-full flex-col justify-between rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] transition-all duration-[180ms] ease-out hover:-translate-y-0.5 hover:border-ink/25 motion-reduce:hover:translate-y-0 md:p-8">
              <div>
                <div
                  role="img"
                  aria-label={TESTIMONIALS_CONTENT.ratingLabel}
                  className="mb-5 flex items-center gap-1"
                >
                  {Array.from({ length: 5 }).map((_, starIndex) => (
                    <Star
                      key={starIndex}
                      aria-hidden="true"
                      className="h-4 w-4 fill-accent text-accent"
                    />
                  ))}
                </div>
                <blockquote className="text-base leading-relaxed text-ink">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <div className="mt-7 flex items-center gap-3.5 border-t border-border pt-5">
                <div
                  aria-hidden="true"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${item.gradient} text-sm font-bold text-surface`}
                >
                  {item.initials}
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{item.name}</p>
                  <p className="text-sm text-muted">
                    {item.role}, {item.company}
                  </p>
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
