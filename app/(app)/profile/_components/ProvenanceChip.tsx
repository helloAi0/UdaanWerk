import { PROVENANCE_CHIP_COPY } from "@/lib/copy/profile";

interface ProvenanceChipProps {
  kind: "github" | "linkedin_pdf" | "credential" | "achievement" | "manual";
  label?: string | null;
  verifiedAt?: string | null;
}

const KIND_STYLES: Record<string, string> = {
  github: "bg-slate-100 text-slate-700 border-slate-200",
  linkedin_pdf: "bg-blue-50 text-blue-700 border-blue-200",
  credential: "bg-purple-50 text-purple-700 border-purple-200",
  achievement: "bg-amber-50 text-amber-700 border-amber-200",
  manual: "bg-gray-50 text-gray-600 border-gray-200",
};

export function ProvenanceChip({ kind, label, verifiedAt }: ProvenanceChipProps) {
  const style = KIND_STYLES[kind] ?? KIND_STYLES["manual"]!;
  const displayLabel = label ?? PROVENANCE_CHIP_COPY.kindLabels[kind] ?? kind;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {verifiedAt && (
        <span
          aria-label={PROVENANCE_CHIP_COPY.verifiedAria}
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-success"
          aria-hidden="false"
        />
      )}
      {displayLabel}
    </span>
  );
}
