import { createClient } from "@/lib/supabase/server";
import { KanbanBoard } from "@/components/applications/KanbanBoard";
import { MILESTONE6_COPY } from "@/lib/copy/milestone6";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: rows } = await supabase
    .from("applications")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  return (
    <section aria-labelledby="applications-heading" className="space-y-6">
      <div>
        <h1
          id="applications-heading"
          className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
        >
          {MILESTONE6_COPY.applications.heading}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {MILESTONE6_COPY.applications.subheading}
        </p>
      </div>

      <KanbanBoard initialItems={rows ?? []} />
    </section>
  );
}
