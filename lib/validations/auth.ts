import { z } from "zod";

export const magicLinkSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Please enter your email address.")
    .email("Please enter a valid email address."),
});

export type MagicLinkInput = z.infer<typeof magicLinkSchema>;
