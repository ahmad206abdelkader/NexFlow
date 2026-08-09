import { z } from "zod";

export const discordApplicationIdSchema = z
  .string()
  .trim()
  .regex(/^(?!0+$)\d{1,20}$/u, "Application ID must be a valid Discord ID.");

export const discordPublicKeySchema = z
  .string()
  .trim()
  .regex(
    /^[0-9a-fA-F]{64}$/u,
    "Public Key must be a 64-character hexadecimal Discord public key.",
  )
  .transform((value) => value.toLowerCase());

export const discordAppCredentialFieldsSchema = z.object({
  applicationId: discordApplicationIdSchema,
  publicKey: discordPublicKeySchema,
});

export type DiscordAppCredential = z.infer<
  typeof discordAppCredentialFieldsSchema
>;

const storedDiscordAppCredentialSchema = discordAppCredentialFieldsSchema
  .extend({ version: z.literal("discord-app-v1") })
  .strict();

export const serializeDiscordAppCredential = (
  credential: DiscordAppCredential,
) =>
  JSON.stringify({
    version: "discord-app-v1",
    ...discordAppCredentialFieldsSchema.parse(credential),
  });

export const parseDiscordAppCredential = (
  value: string,
): DiscordAppCredential => {
  let decoded: unknown;
  try {
    decoded = JSON.parse(value);
  } catch {
    throw new Error("The Discord App credential is invalid.");
  }

  const parsed = storedDiscordAppCredentialSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new Error("The Discord App credential is invalid.");
  }

  return {
    applicationId: parsed.data.applicationId,
    publicKey: parsed.data.publicKey,
  };
};

const variableNameSchema = z
  .string()
  .trim()
  .min(1, "Variable Name is required.")
  .regex(
    /^[A-Za-z_][A-Za-z0-9_]*$/u,
    "Variable Name must start with a letter or underscore and contain only letters, numbers, and underscores.",
  );

export const discordCommandNameSchema = z
  .string()
  .trim()
  .min(1, "Command Name is required.")
  .max(32, "Command Name must be 32 characters or fewer.")
  .regex(
    /^[a-z0-9_-]+$/u,
    "Command Name can contain lowercase letters, numbers, hyphens, and underscores only.",
  );

export const discordTriggerNodeDataSchema = z
  .object({
    variableName: variableNameSchema,
    credentialId: z
      .string()
      .trim()
      .min(1, "Discord Trigger credential is required.")
      .nullable(),
    commandName: discordCommandNameSchema,
    ephemeral: z.boolean().default(false),
  })
  .refine((data) => Boolean(data.credentialId), {
    path: ["credentialId"],
    message: "Discord Trigger credential is required.",
  });

export type DiscordTriggerNodeData = z.infer<
  typeof discordTriggerNodeDataSchema
>;

export const sendDiscordReplyNodeDataSchema = z.object({
  variableName: variableNameSchema,
  text: z.string().trim().min(1, "Reply is required.").max(100_000),
});

export type SendDiscordReplyNodeData = z.infer<
  typeof sendDiscordReplyNodeDataSchema
>;

export const normalizedDiscordInteractionSchema = z
  .object({
    interactionId: z.string().min(1).max(32),
    applicationId: z.string().min(1).max(32),
    command: z
      .object({
        id: z.string().min(1).max(32),
        name: discordCommandNameSchema,
        type: z.literal("CHAT_INPUT"),
        options: z.record(z.string(), z.string()),
      })
      .strict(),
    context: z
      .object({
        guildId: z.string().max(32).nullable(),
        channelId: z.string().max(32).nullable(),
        locale: z.string().max(35).nullable(),
        guildLocale: z.string().max(35).nullable(),
      })
      .strict(),
    user: z
      .object({
        id: z.string().min(1).max(32),
        username: z.string().max(64),
        globalName: z.string().max(64).nullable(),
      })
      .strict(),
  })
  .strict();

export type NormalizedDiscordInteraction = z.infer<
  typeof normalizedDiscordInteractionSchema
>;

export const discordInteractionReceivedEventSchema = z
  .object({
    deliveryId: z.string().min(1),
    workflowId: z.string().min(1),
    triggerNodeId: z.string().min(1),
  })
  .strict();
