import { z } from "zod";
import { PAGINATION } from "@/config/constants";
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

export const createCredentialInputSchema = z.object({
  name: credentialNameSchema,
  provider: credentialProviderSchema,
  secret: credentialSecretSchema
    .trim()
    .min(1, "Credential secret is required."),
});

export const updateCredentialInputSchema = z.object({
  id: z.string().min(1),
  name: credentialNameSchema,
  secret: credentialSecretSchema.optional().default(""),
});

export type CredentialPublic = {
  id: string;
  name: string;
  provider: CredentialProvider;
  createdAt: Date;
  updatedAt: Date;
  hasSecret: true;
};
