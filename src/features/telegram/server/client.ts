import { z } from "zod";

const TELEGRAM_API_ROOT = "https://api.telegram.org";
const DEFAULT_TIMEOUT_MS = 10_000;

export const TELEGRAM_CLIENT_ERROR_CODES = {
  timeout: "TELEGRAM_TIMEOUT",
  unavailable: "TELEGRAM_UNAVAILABLE",
  rejected: "TELEGRAM_REQUEST_REJECTED",
  invalidResponse: "TELEGRAM_INVALID_RESPONSE",
} as const;

type TelegramClientErrorCode =
  (typeof TELEGRAM_CLIENT_ERROR_CODES)[keyof typeof TELEGRAM_CLIENT_ERROR_CODES];

export class TelegramClientError extends Error {
  constructor(
    readonly code: TelegramClientErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "TelegramClientError";
  }
}

const responseEnvelopeSchema = z.object({
  ok: z.boolean(),
  result: z.unknown().optional(),
  error_code: z.number().int().optional(),
  description: z.string().optional(),
});

const botSchema = z.object({
  id: z.union([z.number().int(), z.string()]),
  is_bot: z.literal(true),
  first_name: z.string(),
  username: z.string().optional(),
});

const webhookInfoSchema = z.object({
  url: z.string(),
  pending_update_count: z.number().int().nonnegative(),
  last_error_message: z.string().optional(),
});

const sentMessageSchema = z.object({
  message_id: z.number().int(),
  date: z.number().int().nonnegative(),
  text: z.string().optional(),
  chat: z.object({
    id: z.union([z.number().int(), z.string()]),
  }),
});

export const sanitizeTelegramDescription = (
  description: string | null | undefined,
  botToken?: string,
) => {
  if (!description?.trim()) {
    return null;
  }

  let safe = description.trim();
  if (botToken) {
    safe = safe.split(botToken).join("[REDACTED]");
  }

  return safe
    .replace(/https?:\/\/\S+/giu, "[URL REDACTED]")
    .replace(
      /\b(token|secret|authorization|password)\b(\s*[:=]\s*)\S+/giu,
      "$1$2[REDACTED]",
    )
    .slice(0, 300);
};

type TelegramClientOptions = {
  fetch?: typeof fetch;
  timeoutMs?: number;
};

export const createTelegramClient = (
  botToken: string,
  options: TelegramClientOptions = {},
) => {
  const requestFetch = options.fetch ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const call = async <T>(
    method: string,
    resultSchema: z.ZodType<T>,
    body?: Record<string, unknown>,
  ): Promise<T> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await requestFetch(
        `${TELEGRAM_API_ROOT}/bot${botToken}/${method}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body ?? {}),
          signal: controller.signal,
        },
      );
      const envelope = responseEnvelopeSchema.safeParse(await response.json());

      if (!envelope.success) {
        throw new TelegramClientError(
          TELEGRAM_CLIENT_ERROR_CODES.invalidResponse,
          "Telegram returned an invalid response.",
        );
      }

      if (!response.ok || !envelope.data.ok) {
        const description = sanitizeTelegramDescription(
          envelope.data.description,
          botToken,
        );
        throw new TelegramClientError(
          TELEGRAM_CLIENT_ERROR_CODES.rejected,
          description
            ? `Telegram rejected the request: ${description}`
            : "Telegram rejected the request.",
        );
      }

      const result = resultSchema.safeParse(envelope.data.result);
      if (!result.success) {
        throw new TelegramClientError(
          TELEGRAM_CLIENT_ERROR_CODES.invalidResponse,
          "Telegram returned an invalid response.",
        );
      }

      return result.data;
    } catch (error) {
      if (error instanceof TelegramClientError) {
        throw error;
      }

      if (
        controller.signal.aborted ||
        (error instanceof Error && error.name === "AbortError")
      ) {
        throw new TelegramClientError(
          TELEGRAM_CLIENT_ERROR_CODES.timeout,
          "Telegram did not respond before the request timed out.",
        );
      }

      throw new TelegramClientError(
        TELEGRAM_CLIENT_ERROR_CODES.unavailable,
        "Telegram could not be reached.",
      );
    } finally {
      clearTimeout(timeout);
    }
  };

  return {
    async getMe() {
      const bot = await call("getMe", botSchema);
      return {
        id: String(bot.id),
        firstName: bot.first_name,
        username: bot.username ?? null,
      };
    },
    async setWebhook(input: {
      url: string;
      secretToken: string;
      allowedUpdates: readonly ["message"];
    }) {
      await call("setWebhook", z.literal(true), {
        url: input.url,
        secret_token: input.secretToken,
        allowed_updates: input.allowedUpdates,
      });
      return { configured: true as const };
    },
    async getWebhookInfo() {
      const info = await call("getWebhookInfo", webhookInfoSchema);
      return {
        url: info.url,
        pendingUpdateCount: info.pending_update_count,
        lastErrorMessage: sanitizeTelegramDescription(
          info.last_error_message,
          botToken,
        ),
      };
    },
    async deleteWebhook() {
      await call("deleteWebhook", z.literal(true), {
        drop_pending_updates: false,
      });
      return { deleted: true as const };
    },
    async sendMessage(input: {
      chatId: string;
      text: string;
      disableNotification: boolean;
    }) {
      const message = await call("sendMessage", sentMessageSchema, {
        chat_id: input.chatId,
        text: input.text,
        disable_notification: input.disableNotification,
      });
      return {
        messageId: message.message_id,
        chatId: String(message.chat.id),
        date: message.date,
        text: message.text ?? input.text,
      };
    },
  };
};

export type TelegramClient = ReturnType<typeof createTelegramClient>;
