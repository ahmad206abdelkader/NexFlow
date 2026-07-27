import { z } from "zod";

export const settingsNameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters.")
  .max(80, "Name must be 80 characters or fewer.");

export const settingsProfileSchema = z.object({
  name: settingsNameSchema,
});

export const settingsPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128, "New password must be 128 characters or fewer."),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const settingsSessionIdSchema = z.object({
  sessionId: z.string().min(1),
});

export type SettingsProfileValues = z.infer<typeof settingsProfileSchema>;
export type SettingsPasswordValues = z.infer<typeof settingsPasswordSchema>;
