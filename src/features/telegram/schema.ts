import { z } from "zod";

export const TELEGRAM_WEBHOOK_MAX_BYTES = 256 * 1024;
export const TELEGRAM_MESSAGE_MAX_LENGTH = 4096;

const telegramChatSchema = z
  .object({
    id: z.union([z.number().int(), z.string().min(1).max(128)]),
    type: z.string().min(1).max(64),
    title: z.string().max(512).optional(),
    username: z.string().max(128).optional(),
    first_name: z.string().max(256).optional(),
    last_name: z.string().max(256).optional(),
  })
  .passthrough();

const telegramUserSchema = z
  .object({
    id: z.union([z.number().int(), z.string().min(1).max(128)]),
    is_bot: z.boolean(),
    first_name: z.string().min(1).max(256),
    last_name: z.string().max(256).optional(),
    username: z.string().max(128).optional(),
    language_code: z.string().max(35).optional(),
  })
  .passthrough();

export const telegramUpdateSchema = z
  .object({
    update_id: z.union([z.number().int(), z.string().min(1).max(128)]),
    message: z
      .object({
        message_id: z.number().int(),
        date: z.number().int().nonnegative(),
        text: z.string().max(100_000).optional(),
        chat: telegramChatSchema,
        from: telegramUserSchema.optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

export const normalizedTelegramMessageSchema = z
  .object({
    updateId: z.string().min(1).max(128),
    message: z
      .object({
        id: z.number().int(),
        text: z.string().min(1).max(100_000),
        date: z.number().int().nonnegative(),
        chat: z
          .object({
            id: z.string().min(1).max(128),
            type: z.string().min(1).max(64),
            title: z.string().nullable(),
            username: z.string().nullable(),
            firstName: z.string().nullable(),
            lastName: z.string().nullable(),
          })
          .strict(),
        from: z
          .object({
            id: z.string().min(1).max(128),
            isBot: z.boolean(),
            firstName: z.string(),
            lastName: z.string().nullable(),
            username: z.string().nullable(),
            languageCode: z.string().nullable(),
          })
          .strict()
          .nullable(),
      })
      .strict(),
  })
  .strict();

export type NormalizedTelegramMessage = z.infer<
  typeof normalizedTelegramMessageSchema
>;

const variableNameSchema = z
  .string()
  .trim()
  .min(1, "Variable Name is required.")
  .regex(
    /^[A-Za-z_][A-Za-z0-9_]*$/,
    "Variable Name must start with a letter or underscore and contain only letters, numbers, and underscores.",
  );

export const telegramTriggerNodeDataSchema = z
  .object({
    variableName: variableNameSchema,
    credentialId: z
      .string()
      .trim()
      .min(1, "Telegram Trigger credential is required")
      .nullable(),
  })
  .refine((data) => Boolean(data.credentialId), {
    path: ["credentialId"],
    message: "Telegram Trigger credential is required",
  });

export type TelegramTriggerNodeData = z.infer<
  typeof telegramTriggerNodeDataSchema
>;

export const sendTelegramMessageNodeDataSchema = z
  .object({
    variableName: variableNameSchema,
    credentialId: z
      .string()
      .trim()
      .min(1, "Send Telegram Message credential is required")
      .nullable(),
    chatId: z.string().trim().min(1, "Chat ID is required.").max(256),
    text: z.string().trim().min(1, "Message is required.").max(100_000),
    disableNotification: z.boolean().default(false),
  })
  .refine((data) => Boolean(data.credentialId), {
    path: ["credentialId"],
    message: "Send Telegram Message credential is required",
  });

export type SendTelegramMessageNodeData = z.infer<
  typeof sendTelegramMessageNodeDataSchema
>;

export const telegramUpdateReceivedEventSchema = z.object({
  deliveryId: z.string().min(1).max(128),
  workflowId: z.string().min(1).max(128),
  triggerNodeId: z.string().min(1).max(128),
});

export const normalizeTelegramTextMessage = (
  value: unknown,
): NormalizedTelegramMessage | null => {
  const parsed = telegramUpdateSchema.safeParse(value);
  if (!parsed.success || !parsed.data.message) {
    return null;
  }

  const { message } = parsed.data;
  const text = message.text?.trim();
  if (!text || message.from?.is_bot) {
    return null;
  }

  return normalizedTelegramMessageSchema.parse({
    updateId: String(parsed.data.update_id),
    message: {
      id: message.message_id,
      text: message.text,
      date: message.date,
      chat: {
        id: String(message.chat.id),
        type: message.chat.type,
        title: message.chat.title ?? null,
        username: message.chat.username ?? null,
        firstName: message.chat.first_name ?? null,
        lastName: message.chat.last_name ?? null,
      },
      from: message.from
        ? {
            id: String(message.from.id),
            isBot: message.from.is_bot,
            firstName: message.from.first_name,
            lastName: message.from.last_name ?? null,
            username: message.from.username ?? null,
            languageCode: message.from.language_code ?? null,
          }
        : null,
    },
  });
};
