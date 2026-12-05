import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  DraftResumeSchema,
  RegionModeSchema,
} from "@/lib/pipeline/schemas";
import {
  hasUnresolvedProvenance,
  renderResumeDocx,
  renderResumePdf,
} from "@/lib/pipeline/renderer";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const url = new URL(request.url);
  const format = url.searchParams.get("format") === "docx" ? "docx" : "pdf";
  const regionParse = RegionModeSchema.safeParse(
    url.searchParams.get("region") ?? "us_uk"
  );
  const regionMode = regionParse.success ? regionParse.data : "us_uk";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: gen } = await supabase
    .from("generations")
    .select("id, template_id, draft")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!gen?.draft) {
    return NextResponse.json({ error: "Generation not found" }, { status: 404 });
  }

  const parsedDraft = DraftResumeSchema.safeParse(gen.draft);
  if (!parsedDraft.success) {
    return NextResponse.json({ error: "Invalid draft payload" }, { status: 422 });
  }

  if (hasUnresolvedProvenance(parsedDraft.data)) {
    return NextResponse.json(
      { error: "Export blocked: unresolved provenance bullets present." },
      { status: 409 }
    );
  }

  const templateId = gen.template_id ?? "plain_ats";
  const lastName =
    parsedDraft.data.basics.name.trim().split(/\s+/).pop()?.toLowerCase() ||
    "candidate";
  const roleSlug =
    parsedDraft.data.basics.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "resume";
  const ym = new Date().toISOString().slice(0, 7);
  const filename = `${lastName}_${roleSlug}_${ym}.${format}`;

  if (format === "docx") {
    const buffer = await renderResumeDocx(parsedDraft.data, templateId, regionMode);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  const pdfBuffer = await renderResumePdf(parsedDraft.data, templateId, regionMode);
  return new Response(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
