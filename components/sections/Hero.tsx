"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { AlertCircle, CheckCircle2, Play } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { HERO_CONTENT } from "@/lib/content";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function Hero() {
  const prefersReduced = useReducedMotion();
  const [atsScore, setAtsScore] = useState(
    prefersReduced ? HERO_CONTENT.mockup.atsScore : 0
  );
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReduced) {
      setAtsScore(HERO_CONTENT.mockup.atsScore);
      return;
    }

    let frameId = 0;
    const duration = 950;
    const start = performance.now();
    const target = HERO_CONTENT.mockup.atsScore;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAtsScore(Math.round(eased * target));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [prefersReduced]);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== "mouse" || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-y * 12).toFixed(2)),
      rotateY: Number((x * 12).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (atsScore / HERO_CONTENT.mockup.atsMax) * circumference;

  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative overflow-x-clip bg-[radial-gradient(ellipse_85%_60%_at_50%_0%,var(--color-surface-alt)_0%,var(--color-surface)_75%)] pt-12 pb-16 md:pt-20 md:pb-20 lg:pb-0"
    >
      <div
        aria-hidden="true"
        className="hero-dot-grid pointer-events-none absolute inset-0"
      />

      <div className="relative mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-6 md:px-10 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6 lg:pb-24">
          <Reveal>
            <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-brand shadow-xs">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-accent"
              />
              {HERO_CONTENT.eyebrow}
            </p>

            <h1
              id="hero-heading"
              className="text-[40px] leading-[1.08] font-bold tracking-[-0.02em] text-ink md:text-[64px] md:leading-[1.05]"
            >
              {HERO_CONTENT.headline}
            </h1>

            <p className="mt-6 max-w-[540px] text-lg leading-[1.55] text-muted md:text-[20px]">
              {HERO_CONTENT.subheadline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Button
                href={HERO_CONTENT.primaryCta.href}
                variant="primary"
                size="lg"
              >
                {HERO_CONTENT.primaryCta.label}
              </Button>
              <Button
                href={HERO_CONTENT.secondaryCta.href}
                variant="outline"
                size="lg"
              >
                <Play aria-hidden="true" className="h-4 w-4 fill-current" />
                {HERO_CONTENT.secondaryCta.label}
              </Button>
            </div>

            <p className="mt-5 text-sm text-muted">{HERO_CONTENT.microTrust}</p>
          </Reveal>
        </div>

        <div className="relative z-20 lg:col-span-6 lg:-mb-12">
          <Reveal delay={0.1}>
            <div
              className="relative mx-auto max-w-[520px]"
              style={{ perspective: "1000px" }}
            >
              <div
                ref={cardRef}
                role="region"
                aria-label={HERO_CONTENT.mockup.ariaLabel}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                style={
                  prefersReduced
                    ? undefined
                    : {
                        transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                        transition: "transform 180ms ease-out",
                      }
                }
                className="relative rounded-[16px] border border-border bg-surface p-6 shadow-[var(--shadow-card)] md:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
                  <div className="flex items-center gap-3.5">
                    <div
                      aria-hidden="true"
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-surface"
                    >
                      {HERO_CONTENT.mockup.initials}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-[family-name:var(--font-display)] text-lg font-bold text-ink">
                          {HERO_CONTENT.mockup.name}
                        </p>
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          <CheckCircle2
                            aria-hidden="true"
                            className="h-3.5 w-3.5 text-success"
                          />
                          {HERO_CONTENT.mockup.verifiedLabel}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-muted">
                        {HERO_CONTENT.mockup.role} · {HERO_CONTENT.mockup.location}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-[12px] border border-border bg-surface-alt px-3 py-2">
                    <div className="relative h-14 w-14 shrink-0">
                      <svg
                        viewBox="0 0 64 64"
                        className="h-14 w-14 -rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx="32"
                          cy="32"
                          r={radius}
                          fill="none"
                          stroke="var(--color-border)"
                          strokeWidth="6"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r={radius}
                          fill="none"
                          stroke="var(--color-success)"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={circumference}
                          strokeDashoffset={strokeDashoffset}
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center font-[family-name:var(--font-display)] text-sm font-bold text-ink">
                        {atsScore}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted">
                        {HERO_CONTENT.mockup.atsLabel}
                      </p>
                      <p className="text-sm font-bold text-ink">
                        {atsScore}/{HERO_CONTENT.mockup.atsMax}{" "}
                        <span className="text-emerald-800">
                          {HERO_CONTENT.mockup.atsStatus}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="mb-3 text-xs font-semibold tracking-wider text-muted uppercase">
                    {HERO_CONTENT.mockup.sectionHeading}
                  </p>
                  <ul className="space-y-3.5">
                    {HERO_CONTENT.mockup.bullets.map((bullet) => (
                      <li
                        key={bullet.source}
                        className="rounded-[12px] border border-border/80 bg-surface-alt/60 p-3.5"
                      >
                        <p className="text-sm leading-snug text-ink">
                          {bullet.text}
                        </p>
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-brand">
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-success"
                          />
                          {bullet.source}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex items-center justify-end">
                  <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink shadow-[var(--shadow-card)]">
                    <AlertCircle
                      aria-hidden="true"
                      className="h-3.5 w-3.5 text-accent-600"
                    />
                    <span>{HERO_CONTENT.mockup.missingKeywordBadge}</span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
