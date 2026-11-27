"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { achievementCreateSchema } from "@/lib/validations/achievement";

export async function createAchievement(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const rawTags = formData.get("tags");
  const tags = typeof rawTags === "string" && rawTags.trim()
    ? rawTags.split(",").map((t) => t.trim()).filter(Boolean)
    : [];

  const parsed = achievementCreateSchema.safeParse({
    occurred_on: formData.get("occurred_on"),
    raw_text: formData.get("raw_text"),
    tags,
  });

  if (!parsed.success)
    return { success: false, error: parsed.error.issues[0]?.message };

  const { error } = await supabase.from("achievements").insert({
    user_id: user.id,
    occurred_on: parsed.data.occurred_on,
    raw_text: parsed.data.raw_text,
    tags: parsed.data.tags,
  });

  if (error) return { success: false, error: error.message };

  revalidatePath("/profile/journal");
  revalidatePath("/profile");
  return { success: true };
}

export async function deleteAchievement(
  achievementId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const { error } = await supabase
    .from("achievements")
    .delete()
    .eq("id", achievementId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/profile/journal");
  revalidatePath("/profile");
  return { success: true };
}
