import { startGithubOAuth } from "@/app/(app)/profile/github/actions";
import { Github } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function ConnectGithub() {
  return (
    <div className="rounded-[16px] border border-dashed border-border bg-surface px-6 py-12 text-center">
      <div
        aria-hidden="true"
        className="mx-auto mb-5 inline-flex h-12 w-12 items-center justify-center rounded-[12px] bg-brand/8 text-brand"
      >
        <Github className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-ink">Connect GitHub</h2>
      <p className="mx-auto mt-2 max-w-[400px] text-sm text-muted">
        Grant read-only access to your public repos. We fetch code, READMEs, and topics — no writes, no clones.
      </p>
      <form action={startGithubOAuth} className="mt-6">
        <Button type="submit" variant="primary" size="md">
          <Github aria-hidden="true" className="h-4 w-4" />
          Connect GitHub
        </Button>
      </form>
    </div>
  );
}
