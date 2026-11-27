import { z } from "zod";

export const credentialUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Name is required.").max(200),
  issuer: z.string().trim().max(200).optional().nullable(),
  issued_on: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD.")
    .optional()
    .nullable(),
  expires_on: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD.")
    .optional()
    .nullable(),
  credential_url: z
    .string()
    .trim()
    .url("Must be a valid URL.")
    .optional()
    .nullable()
    .or(z.literal("")),
  verification_status: z
    .enum(["unverified", "self_attested", "verified"])
    .default("unverified"),
});

export type CredentialUpsertInput = z.infer<typeof credentialUpsertSchema>;
