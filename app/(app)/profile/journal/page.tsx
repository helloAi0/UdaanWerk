import Link from "next/link";
import { ArrowLeft, Award } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AchievementComposer } from "@/components/profile/journal/AchievementComposer";
import { AchievementGroup } from "@/components/profile/journal/AchievementGroup";

export const dynamic = "force-dynamic";

function groupByMonth(
  achievements: Array<{ id: string; occurred_on: string | null; raw_text: string; tags: string[] | null; created_at: string }>
): Array<{ monthLabel: string; items: typeof achievements }> {
  const groups = new Map<string, typeof achievements>();
  for (const a of achievements) {
    const date = a.occurred_on ? new Date(a.occurred_on) : new Date(a.created_at);
    const key = date.toLocaleDateString("en-US", { year: "numeric", month: "long" });
    const existing = groups.get(key) ?? [];
    existing.push(a);
    groups.set(key, existing);
  }
  return Array.from(groups.entries()).map(([monthLabel, items]) => ({ monthLabel, items }));
}

export default async function JournalPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: achievements } = await supabase
    .from("achievements")
    .select("id, occurred_on, raw_text, tags, created_at")
    .eq("user_id", user.id)
    .order("occurred_on", { ascending: false });

  const groups = groupByMonth(achievements ?? []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Profile
        </Link>
      </div>

      <div className="flex items-center gap-2.5">
        <Award className="h-6 w-6 text-ink" aria-hidden="true" />
        <h1 className="text-[26px] font-bold tracking-[-0.02em] text-ink">Achievement Journal</h1>
      </div>
      <p className="text-sm text-muted">
        Fast-capture wins, launches, and results. Press <kbd className="rounded border border-border bg-surface-alt px-1.5 py-0.5 text-xs font-mono">N</kbd> anywhere on this page to open the composer.
      </p>

      <AchievementComposer />

      {groups.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-border bg-surface px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink">Nothing logged yet.</p>
          <p className="mt-1 text-sm text-muted">
            Add your first achievement above. Speed is the goal — one sentence is enough.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.map((group) => (
            <AchievementGroup key={group.monthLabel} monthLabel={group.monthLabel} items={group.items} />
          ))}
        </div>
      )}
    </div>
  );
}
