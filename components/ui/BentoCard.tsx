import type { ReactNode } from "react";

interface BentoCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  spanTwo?: boolean;
  className?: string;
}

export function BentoCard({
  icon,
  title,
  description,
  spanTwo = false,
  className = "",
}: BentoCardProps) {
  return (
    <article
      className={[
        "group relative flex flex-col justify-between rounded-[16px] border border-border bg-surface p-6 md:p-8",
        "shadow-[var(--shadow-card)] transition-all duration-[180ms] ease-out",
        "hover:-translate-y-0.5 hover:border-ink/25 motion-reduce:hover:translate-y-0",
        spanTwo ? "md:col-span-2" : "md:col-span-1",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div>
        <div
          className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-brand/8 text-brand transition-colors duration-[180ms] group-hover:bg-accent/15 group-hover:text-accent-600"
          aria-hidden="true"
        >
          {icon}
        </div>
        <h3 className="mb-2.5 text-[22px] font-bold leading-[1.15] tracking-[-0.02em] text-ink md:text-[28px]">
          {title}
        </h3>
        <p className="text-base leading-relaxed text-muted">{description}</p>
      </div>
    </article>
  );
}
