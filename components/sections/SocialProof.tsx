"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { SOCIAL_PROOF_CONTENT } from "@/lib/content";

interface MetricCounterProps {
  value: number;
  decimals: number;
  suffix: string;
  label: string;
}

function MetricCounter({ value, decimals, suffix, label }: MetricCounterProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (!inView) return;
    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    let frameId = 0;
    const duration = 900;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = eased * value;
      setDisplay(decimals > 0 ? Number(current.toFixed(decimals)) : Math.round(current));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [inView, prefersReduced, value, decimals]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : display.toLocaleString("en-US");

  return (
    <div ref={ref} className="text-center md:text-left">
      <p className="font-[family-name:var(--font-display)] text-[28px] font-bold tracking-[-0.02em] text-ink md:text-[34px]">
        {formatted}
        {suffix}
      </p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );
}

const WORDMARK_STYLES = [
  "font-bold tracking-tight uppercase",
  "font-semibold tracking-wide",
  "font-bold tracking-[-0.03em]",
  "font-semibold tracking-widest uppercase text-sm",
  "font-bold tracking-normal",
  "font-semibold italic tracking-tight",
] as const;

export function SocialProof() {
  return (
    <section
      id="social-proof"
      aria-labelledby="social-proof-heading"
      className="border-y border-border bg-surface-alt/70 pt-14 pb-14 md:pt-16 md:pb-16 lg:pt-24"
    >
      <div className="mx-auto max-w-[1200px] px-6 md:px-10">
        <h2
          id="social-proof-heading"
          className="text-center text-sm font-semibold tracking-wide text-muted uppercase"
        >
          {SOCIAL_PROOF_CONTENT.heading}
        </h2>

        <ul className="mt-7 grid grid-cols-2 items-center justify-items-center gap-6 sm:grid-cols-3 lg:grid-cols-6">
          {SOCIAL_PROOF_CONTENT.companies.map((company, index) => (
            <li key={company}>
              <span
                className={`inline-block font-[family-name:var(--font-display)] text-lg text-ink opacity-60 transition-opacity duration-200 hover:opacity-100 ${
                  WORDMARK_STYLES[index % WORDMARK_STYLES.length]
                }`}
              >
                {company}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-12 grid grid-cols-2 gap-8 border-t border-border pt-10 md:grid-cols-4">
          {SOCIAL_PROOF_CONTENT.metrics.map((metric) => (
            <MetricCounter
              key={metric.label}
              value={metric.value}
              decimals={metric.decimals}
              suffix={metric.suffix}
              label={metric.label}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
