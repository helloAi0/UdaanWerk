"use client";

import { useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { uploadLinkedIn } from "@/app/(app)/profile/linkedin/actions";
import { Button } from "@/components/ui/Button";
import { useRouter } from "next/navigation";
import { LINKEDIN_PROFILE_COPY } from "@/lib/copy/profile";

interface UploadDropzoneProps {
  alreadyConnected: boolean;
}

export function UploadDropzone({ alreadyConnected }: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const router = useRouter();

  const copy = LINKEDIN_PROFILE_COPY.dropzone;

  const handleFile = (file: File) => {
    if (file.type !== "application/pdf") {
      setError(copy.onlyPdfError);
      return;
    }
    setError(null);

    startTransition(async () => {
      const fd = new FormData();
      fd.append("file", file);
      const result = await uploadLinkedIn(fd);
      if (!result.success) {
        setError(result.error ?? copy.uploadFailedError);
        return;
      }
      router.push(`/profile/linkedin/review?upload_id=${result.uploadId}`);
    });
  };

  return (
    <div className="space-y-3">
      {alreadyConnected && (
        <p className="text-sm text-muted">
          {copy.alreadyConnectedNotice}
        </p>
      )}

      <div
        role="region"
        aria-label={copy.regionAria}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) handleFile(file);
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        tabIndex={0}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-[16px] border-2 border-dashed px-6 py-14 text-center transition-colors ${
          isDragging
            ? "border-brand bg-brand/5"
            : "border-border bg-surface hover:border-brand/40"
        }`}
      >
        <Upload
          aria-hidden="true"
          className={`mb-4 h-10 w-10 ${isDragging ? "text-brand" : "text-muted"}`}
        />
        <p className="text-sm font-semibold text-ink">
          {isPending ? copy.uploadingLabel : copy.idleLabel}
        </p>
        <p className="mt-1 text-sm text-muted">{copy.browseHint}</p>
        <p className="mt-2 text-xs text-muted">{copy.constraintsHint}</p>

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="sr-only"
          aria-label={copy.fileInputAria}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-accent-600">
          {error}
        </p>
      )}

      <div className="rounded-[12px] border border-border bg-surface-alt/60 px-4 py-3">
        <p className="text-xs font-medium text-ink">{copy.howToTitle}</p>
        <ol className="mt-1.5 list-decimal list-inside space-y-0.5 text-xs text-muted">
          {copy.howToSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>

      <div className="mt-4">
        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={isPending}
          onClick={() => inputRef.current?.click()}
        >
          <Upload aria-hidden="true" className="h-4 w-4" />
          {isPending ? copy.buttonUploading : copy.buttonIdle}
        </Button>
      </div>
    </div>
  );
}
