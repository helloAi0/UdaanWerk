import { createClient } from "@/lib/supabase/server";
import { GenerateWorkbench } from "@/components/generate/GenerateWorkbench";
import { GENERATE_COPY } from "@/lib/copy/generate";
import type { RegionMode } from "@/lib/pipeline/schemas";

export const dynamic = "force-dynamic";

export default async function GeneratePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [profileRes, prevGenRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("region_mode, locale")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("generations")
      .select("score, provenance")
      .eq("user_id", user.id)
      .eq("status", "complete")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const defaultRegion: RegionMode =
    (profileRes.data?.region_mode as RegionMode | null) ?? "us_uk";
  const locale = profileRes.data?.locale ?? "en-US";
  const prevProvenance = Array.isArray(prevGenRes.data?.provenance)
    ? prevGenRes.data.provenance
    : [];

  return (
    <section aria-labelledby="generate-heading" className="space-y-6">
      <div>
        <h1
          id="generate-heading"
          className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-ink md:text-[32px]"
        >
          {GENERATE_COPY.pageTitle}
        </h1>
        <p className="mt-1 text-sm text-muted">{GENERATE_COPY.pageSubtitle}</p>
      </div>

      <GenerateWorkbench
        defaultRegion={defaultRegion}
        locale={locale}
        previousGeneration={
          prevGenRes.data
            ? {
                score: prevGenRes.data.score,
                bulletCount: prevProvenance.length,
              }
            : null
        }
      />
    </section>
  );
}
