import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  CoverLetterDraftSchema,
  hasUnresolvedCoverLetter,
  renderCoverLetterDocx,
  renderCoverLetterPdf,
} from "@/lib/pipeline/cover-letter";
import { RegionModeSchema } from "@/lib/pipeline/schemas";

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
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: cl } = await supabase
    .from("cover_letters")
    .select("draft, company, role")
    .eq("generation_id", id)
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!cl?.draft) {
    return NextResponse.json({ error: "Cover letter not found" }, { status: 404 });
  }

  const parsed = CoverLetterDraftSchema.safeParse(cl.draft);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cover letter" }, { status: 422 });
  }

  if (hasUnresolvedCoverLetter(parsed.data)) {
    return NextResponse.json(
      { error: "Export blocked: unresolved provenance or clichés detected." },
      { status: 409 }
    );
  }

  const slug = cl.company.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "company";
  const filename = `cover-letter_${slug}.${format}`;

  if (format === "docx") {
    const buffer = await renderCoverLetterDocx(parsed.data);
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  }

  const pdfBuffer = await renderCoverLetterPdf(parsed.data, regionMode);
  return new Response(new Uint8Array(pdfBuffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
