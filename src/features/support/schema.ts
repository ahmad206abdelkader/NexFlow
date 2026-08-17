import { z } from "zod";

export const supportMessageSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(3, "Enter a subject with at least 3 characters.")
    .max(120, "Keep the subject under 120 characters.")
    .regex(/^[^\r\n]+$/, "The subject must be a single line."),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more so we can help.")
    .max(4000, "Keep the message under 4,000 characters."),
});

export type SupportMessageValues = z.infer<typeof supportMessageSchema>;
