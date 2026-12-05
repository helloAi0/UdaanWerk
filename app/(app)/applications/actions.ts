"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationStatus } from "@/lib/supabase/database.types";

const StatusSchema = z.enum([
  "saved",
  "applied",
  "interviewing",
  "offer",
  "rejected",
  "ghosted",
]);

const CreateSchema = z.object({
  company: z.string().trim().min(1, "Company is required.").max(120),
  role: z.string().trim().min(1, "Role is required.").max(120),
  generation_id: z.string().uuid().optional().nullable(),
  job_id: z.string().uuid().optional().nullable(),
  status: StatusSchema.default("saved"),
  next_action_on: z.string().optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

export async function createApplication(input: {
  company: string;
  role: string;
  generation_id?: string | null;
  job_id?: string | null;
  status?: ApplicationStatus;
  next_action_on?: string | null;
  notes?: string | null;
}): Promise<{ success: boolean; id?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsed = CreateSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid application data.",
    };
  }

  const { data, error } = await supabase
    .from("applications")
    .insert({
      user_id: user.id,
      company: parsed.data.company,
      role: parsed.data.role,
      generation_id: parsed.data.generation_id ?? null,
      job_id: parsed.data.job_id ?? null,
      status: parsed.data.status,
      applied_on:
        parsed.data.status === "applied"
          ? new Date().toISOString().slice(0, 10)
          : null,
      next_action_on: parsed.data.next_action_on || null,
      notes: parsed.data.notes || null,
    })
    .select("id")
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/applications");
  revalidatePath("/dashboard");
  return { success: true, id: data.id };
}

export async function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const parsedStatus = StatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { success: false, error: "Invalid status." };
  }

  const updatePayload: {
    status: ApplicationStatus;
    updated_at: string;
    applied_on?: string;
  } = {
    status: parsedStatus.data,
    updated_at: new Date().toISOString(),
  };
  if (parsedStatus.data === "applied") {
    updatePayload.applied_on = new Date().toISOString().slice(0, 10);
  }

  const { error } = await supabase
    .from("applications")
    .update(updatePayload)
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/applications");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteApplication(
  applicationId: string
): Promise<{ success: boolean; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated." };

  const { error } = await supabase
    .from("applications")
    .delete()
    .eq("id", applicationId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/applications");
  revalidatePath("/dashboard");
  return { success: true };
}
