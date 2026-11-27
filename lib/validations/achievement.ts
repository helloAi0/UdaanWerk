import { z } from "zod";

export const achievementCreateSchema = z.object({
  occurred_on: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD."),
  raw_text: z
    .string()
    .trim()
    .min(10, "Describe the achievement in at least 10 characters.")
    .max(1000),
  tags: z
    .array(z.string().trim().max(40))
    .max(10)
    .optional()
    .default([]),
});

export type AchievementCreateInput = z.infer<typeof achievementCreateSchema>;
