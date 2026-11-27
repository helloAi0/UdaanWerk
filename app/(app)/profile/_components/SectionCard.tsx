import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";

interface SectionCardProps {
  icon: ReactNode;
  title: string;
  description: string;
  connected: boolean;
  connectedLabel: string;
}

export function SectionCard({ icon, title, description, connected, connectedLabel }: SectionCardProps) {
  return (
    <div
      className={`flex h-full flex-col rounded-[16px] border p-6 shadow-[var(--shadow-card)] transition-all duration-[180ms] hover:-translate-y-0.5 hover:border-ink/20 motion-reduce:hover:translate-y-0 ${
        connected
          ? "border-emerald-200 bg-emerald-50/60"
          : "border-border bg-surface"
      }`}
    >
      <div
        aria-hidden="true"
        className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[12px] ${
          connected ? "bg-success/15 text-success" : "bg-brand/8 text-brand"
        }`}
      >
        {icon}
      </div>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{description}</p>
      {connected && (
        <div className="mt-4 flex items-center gap-1.5 text-sm font-medium text-emerald-700">
          <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span>{connectedLabel}</span>
        </div>
      )}
    </div>
  );
}
