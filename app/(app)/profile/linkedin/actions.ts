"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseLinkedInPdf } from "@/lib/linkedin/parse";
import { parsedToLinkedInDraft } from "@/lib/linkedin/transform";
import { linkedInConfirmSchema } from "@/lib/validations/linkedin";
import type { Json } from "@/lib/supabase/database.types";
import type { LinkedInDraft } from "@/lib/linkedin/transform";

const BUCKET = "linkedin-uploads";
const LOW_CONFIDENCE_THRESHOLD = 0.5;
const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export async function uploadLinkedIn(
  formData: FormData
): Promise<{ success: boolean; uploadId?: string; lowConfidence?: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const file = formData.get("file");
  if (!(file instanceof File)) return { success: false, error: "No file provided." };
  if (file.type !== "application/pdf") return { success: false, error: "Only PDF files are accepted." };
  if (file.size > MAX_PDF_BYTES) return { success: false, error: "File must be under 10 MB." };

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const storagePath = `${user.id}/${Date.now()}_linkedin.pdf`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, {
      contentType: "application/pdf",
      upsert: false,
    });
  if (uploadError) return { success: false, error: uploadError.message };

  // Parse PDF server-side — raw bytes and text are never logged
  let parsed;
  try {
    parsed = await parseLinkedInPdf(buffer);
  } catch {
    // Fall back gracefully
    const { data: row } = await supabase.from("linkedin_uploads").insert({
      user_id: user.id,
      storage_path: storagePath,
      parse_state: "failed",
      parsed_json: null,
      confidence: 0,
    }).select("id").single();

    return { success: true, uploadId: row?.id, lowConfidence: true };
  }

  const draft = parsedToLinkedInDraft(parsed);
  const parseState = parsed.confidence < LOW_CONFIDENCE_THRESHOLD
    ? "low_confidence"
    : "parsed";

  const { data: row } = await supabase.from("linkedin_uploads").insert({
    user_id: user.id,
    storage_path: storagePath,
    parse_state: parseState,
    parsed_json: draft as unknown as Json,
    confidence: parsed.confidence,
  }).select("id").single();

  return {
    success: true,
    uploadId: row?.id,
    lowConfidence: parseState === "low_confidence",
  };
}

export async function confirmLinkedIn(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const rawData = {
    upload_id: formData.get("upload_id"),
    name: formData.get("name"),
    label: formData.get("label"),
    email: formData.get("email"),
    location: formData.get("location"),
    summary: formData.get("summary"),
    work: JSON.parse((formData.get("work") as string) ?? "[]"),
    education: JSON.parse((formData.get("education") as string) ?? "[]"),
    certificates: JSON.parse((formData.get("certificates") as string) ?? "[]"),
  };

  const parsed = linkedInConfirmSchema.safeParse(rawData);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Validation error." };
  }

  const { upload_id, ...draftData } = parsed.data;

  // Verify upload belongs to this user
  const { data: upload } = await supabase
    .from("linkedin_uploads")
    .select("id, storage_path, parse_state")
    .eq("id", upload_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!upload || upload.parse_state === "confirmed") {
    return { success: false, error: "Upload not found or already confirmed." };
  }

  const confirmedDraft: LinkedInDraft = {
    basics: {
      name: draftData.name,
      label: draftData.label ?? null,
      email: draftData.email ?? null,
      location: draftData.location ?? null,
      summary: draftData.summary ?? null,
    },
    work: draftData.work.map((w) => ({
      company: w.company,
      position: w.position,
      startDate: w.startDate ?? null,
      endDate: w.endDate ?? null,
      summary: w.summary ?? null,
    })),
    education: draftData.education.map((e) => ({
      institution: e.institution,
      area: e.area ?? null,
      studyType: e.studyType ?? null,
      startDate: e.startDate ?? null,
      endDate: e.endDate ?? null,
      gpa: e.gpa ?? null,
    })),
    certificates: draftData.certificates.map((c) => ({
      name: c.name,
      issuer: c.issuer ?? null,
      date: c.date ?? null,
      url: c.url ?? null,
    })),
  };

  // Check if linkedin source already exists
  const { data: existingSource } = await supabase
    .from("sources")
    .select("id")
    .eq("user_id", user.id)
    .eq("kind", "linkedin_pdf")
    .maybeSingle();

  if (existingSource) {
    await supabase.from("sources").update({
      payload: { draft: confirmedDraft as unknown as Json } as unknown as Json,
      label: `LinkedIn · ${draftData.name}`,
      verified_at: new Date().toISOString(),
    }).eq("id", existingSource.id);
  } else {
    await supabase.from("sources").insert({
      user_id: user.id,
      kind: "linkedin_pdf",
      label: `LinkedIn · ${draftData.name}`,
      payload: { draft: confirmedDraft as unknown as Json } as unknown as Json,
      verified_at: new Date().toISOString(),
    });
  }

  // Update master_profiles basics if name not set
  const { data: master } = await supabase
    .from("master_profiles")
    .select("data")
    .eq("user_id", user.id)
    .maybeSingle();

  const existingData = (master?.data ?? {}) as Record<string, Json>;
  const existingBasics = (existingData["basics"] ?? {}) as Record<string, Json>;
  if (!existingBasics["name"]) {
    await supabase.from("master_profiles").update({
      data: {
        ...existingData,
        basics: {
          ...existingBasics,
          name: draftData.name as unknown as Json,
          label: (draftData.label ?? "") as unknown as Json,
          email: (draftData.email ?? "") as unknown as Json,
        },
        work: draftData.work as unknown as Json,
        education: draftData.education as unknown as Json,
        updated_at: new Date().toISOString() as unknown as Json,
      } as unknown as Json,
      updated_at: new Date().toISOString(),
    }).eq("user_id", user.id);
  }

  // Mark upload as confirmed and clear parsed_json (privacy)
  const admin = createAdminClient();
  await admin.from("linkedin_uploads").update({
    parse_state: "confirmed",
    parsed_json: null, // wipe raw extraction after confirm
  }).eq("id", upload_id);

  revalidatePath("/profile/linkedin");
  revalidatePath("/profile");
  return { success: true };
}
