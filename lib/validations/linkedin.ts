import { z } from "zod";

export const linkedInConfirmSchema = z.object({
  upload_id: z.string().uuid(),
  name: z.string().trim().min(1, "Name is required.").max(200),
  label: z.string().trim().max(200).optional().nullable(),
  email: z.string().trim().email().optional().nullable().or(z.literal("")),
  location: z.string().trim().max(200).optional().nullable(),
  summary: z.string().trim().max(2000).optional().nullable(),
  work: z
    .array(
      z.object({
        company: z.string().trim().min(1),
        position: z.string().trim().min(1),
        startDate: z.string().trim().optional().nullable(),
        endDate: z.string().trim().optional().nullable(),
        summary: z.string().trim().max(500).optional().nullable(),
      })
    )
    .max(30),
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1),
        area: z.string().trim().optional().nullable(),
        studyType: z.string().trim().optional().nullable(),
        startDate: z.string().trim().optional().nullable(),
        endDate: z.string().trim().optional().nullable(),
        gpa: z.string().trim().optional().nullable(),
      })
    )
    .max(10),
  certificates: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        issuer: z.string().trim().optional().nullable(),
        date: z.string().trim().optional().nullable(),
        url: z.string().trim().url().optional().nullable().or(z.literal("")),
      })
    )
    .max(50),
});

export type LinkedInConfirmInput = z.infer<typeof linkedInConfirmSchema>;
