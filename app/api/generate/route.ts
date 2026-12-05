import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { assembleMasterProfile } from "@/lib/assembler";
import { runGenerationPipeline } from "@/lib/pipeline/runner";
import { RegionModeSchema } from "@/lib/pipeline/schemas";
import type { Json } from "@/lib/supabase/database.types";

const RequestSchema = z.object({
  jdText: z.string().min(40, "Job description must be at least 40 characters.").max(20_000),
  templateId: z.string().min(1).default("plain_ats"),
  regionMode: RegionModeSchema.default("us_uk"),
  locale: z.string().default("en-US"),
});

function toScoreBucket(score: number): string {
  if (score >= 90) return "90-100";
  if (score >= 75) return "75-89";
  if (score >= 60) return "60-74";
  return "0-59";
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { jdText, templateId, regionMode, locale } = parsed.data;

  // Enforce Free-tier monthly quota (max 3/month)
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const { count: monthlyCount } = await supabase
    .from("generations")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", monthStart.toISOString());

  if ((monthlyCount ?? 0) >= 3) {
    return NextResponse.json(
      { error: "Free-tier monthly limit reached (3 generations/month)." },
      { status: 429 }
    );
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      };

      try {
        const [masterProfile, sourcesRes, credsRes, achsRes, picksRes] =
          await Promise.all([
            assembleMasterProfile(user.id),
            supabase
              .from("sources")
              .select("id, kind")
              .eq("user_id", user.id),
            supabase
              .from("credentials")
              .select("id")
              .eq("user_id", user.id)
              .in("verification_status", ["self_attested", "verified"]),
            supabase
              .from("achievements")
              .select("id")
              .eq("user_id", user.id),
            supabase
              .from("resume_picks")
              .select("credential_id")
              .eq("user_id", user.id),
          ]);

        const sources = sourcesRes.data ?? [];
        const inventory = {
          sourceIdsByKind: {
            github: sources.find((s) => s.kind === "github")?.id,
            linkedin_pdf: sources.find((s) => s.kind === "linkedin_pdf")?.id,
          },
          credentialIds: (credsRes.data ?? []).map((c) => c.id),
          achievementIds: (achsRes.data ?? []).map((a) => a.id),
        };
        const preferredCredentialIds = (picksRes.data ?? []).map(
          (p) => p.credential_id
        );

        // Insert job + generation rows
        const { data: jobRow, error: jobErr } = await supabase
          .from("jobs")
          .insert({
            user_id: user.id,
            jd_text: jdText,
            locale,
          })
          .select("id")
          .single();

        if (jobErr || !jobRow) {
          throw new Error(jobErr?.message ?? "Failed to create job record.");
        }

        const { data: genRow, error: genErr } = await supabase
          .from("generations")
          .insert({
            user_id: user.id,
            job_id: jobRow.id,
            template_id: templateId,
            status: "running",
          })
          .select("id")
          .single();

        if (genErr || !genRow) {
          throw new Error(genErr?.message ?? "Failed to create generation record.");
        }

        const result = await runGenerationPipeline({
          jdText,
          locale,
          regionMode,
          templateId,
          tier: "free",
          masterProfile,
          inventory,
          preferredCredentialIds,
          onProgress: (ev) => sendEvent("progress", ev),
        });

        await Promise.all([
          supabase
            .from("jobs")
            .update({
              title: result.jobSignals.title,
              parsed: result.jobSignals as unknown as Json,
            })
            .eq("id", jobRow.id),
          supabase
            .from("generations")
            .update({
              status: "complete",
              score: result.audit.atsScore,
              draft: result.draft as unknown as Json,
              provenance: result.draft.provenance as unknown as Json,
              model: result.tokenUsage.model,
              token_usage: result.tokenUsage as unknown as Json,
            })
            .eq("id", genRow.id),
        ]);

        // Anonymized analytics_events insert (zero user_id, zero free text)
        const admin = createAdminClient();
        await admin.from("analytics_events").insert({
          template_id: templateId,
          role_family: result.jobSignals.roleFamily,
          region_mode: regionMode,
          score_bucket: toScoreBucket(result.audit.atsScore),
          retry_reason: result.retryReason,
        });

        sendEvent("result", {
          generationId: genRow.id,
          jobSignals: result.jobSignals,
          draft: result.draft,
          audit: result.audit,
          tokenUsage: result.tokenUsage,
        });
      } catch (err) {
        sendEvent("error", {
          message: err instanceof Error ? err.message : "Generation failed.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
