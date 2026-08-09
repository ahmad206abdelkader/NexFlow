import { z } from "zod";
import { PAGINATION } from "@/config/constants";
import {
  discordApplicationIdSchema,
  discordPublicKeySchema,
} from "@/features/discord/schema";
import { CredentialProvider } from "@/generated/prisma";

export const credentialProviderSchema = z.enum(CredentialProvider);

const credentialNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required.")
  .max(100, "Name must be 100 characters or fewer.");

const credentialSecretSchema = z
  .string()
  .max(10_000, "Credential secret is too long.");

export const credentialsListInputSchema = z.object({
  page: z.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
  pageSize: z
    .number()
    .int()
    .min(PAGINATION.MIN_PAGE_SIZE)
    .max(PAGINATION.MAX_PAGE_SIZE)
    .default(PAGINATION.DEFAULT_PAGE_SIZE),
  search: z.string().trim().max(100).default(""),
  provider: credentialProviderSchema.optional(),
});

export const credentialIdInputSchema = z.object({
  id: z.string().min(1),
});

const credentialInputBaseSchema = z.object({
  name: credentialNameSchema,
});

export const createCredentialInputSchema = z.discriminatedUnion("provider", [
  credentialInputBaseSchema.extend({
    provider: z.enum([
      CredentialProvider.GEMINI,
      CredentialProvider.TELEGRAM_BOT,
    ]),
    secret: credentialSecretSchema
      .trim()
      .min(1, "Credential secret is required."),
  }),
  credentialInputBaseSchema.extend({
    provider: z.literal(CredentialProvider.DISCORD_APP),
    applicationId: discordApplicationIdSchema,
    publicKey: discordPublicKeySchema,
  }),
]);

export const updateCredentialInputSchema = z
  .object({
    id: z.string().min(1),
    name: credentialNameSchema,
    secret: credentialSecretSchema.optional().default(""),
    applicationId: z.string().trim().max(20).optional().default(""),
    publicKey: z.string().trim().max(64).optional().default(""),
  })
  .superRefine((input, ctx) => {
    const hasApplicationId = input.applicationId.length > 0;
    const hasPublicKey = input.publicKey.length > 0;
    if (hasApplicationId !== hasPublicKey) {
      ctx.addIssue({
        code: "custom",
        path: [hasApplicationId ? "publicKey" : "applicationId"],
        message:
          "Application ID and Public Key must both be provided when replacing a Discord credential.",
      });
      return;
    }
    if (!hasApplicationId) {
      return;
    }

    for (const issue of discordApplicationIdSchema.safeParse(
      input.applicationId,
    ).error?.issues ?? []) {
      ctx.addIssue({ ...issue, path: ["applicationId", ...issue.path] });
    }
    for (const issue of discordPublicKeySchema.safeParse(input.publicKey).error
      ?.issues ?? []) {
      ctx.addIssue({ ...issue, path: ["publicKey", ...issue.path] });
    }
  });

export type CredentialPublic = {
  id: string;
  name: string;
  provider: CredentialProvider;
  createdAt: Date;
  updatedAt: Date;
  hasSecret: true;
};
