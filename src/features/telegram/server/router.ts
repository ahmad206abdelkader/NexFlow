import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getPublicApplicationUrl } from "@/features/webhooks/server/public-application-url";
import {
  generateWebhookSecret,
  hashWebhookSecret,
} from "@/features/webhooks/server/secret";
import { NodeType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { createTRPCRouter, ProtectedProcedure } from "@/trpc/init";
import { telegramTriggerNodeDataSchema } from "../schema";
import { createTelegramClient, TelegramClientError } from "./client";
import { resolveOwnedTelegramBotToken } from "./credential";

const telegramWebhookIdentitySchema = z.object({
  workflowId: z.string().min(1).max(128),
  triggerNodeId: z.string().min(1).max(128),
});

const configureTelegramWebhookSchema = telegramWebhookIdentitySchema.extend({
  credentialId: z.string().min(1).max(128),
});

type OwnedTelegramTrigger = {
  id: string;
  type: NodeType;
  data: unknown;
};

type FindOwnedTelegramTrigger = (input: {
  workflowId: string;
  triggerNodeId: string;
  userId: string;
}) => Promise<OwnedTelegramTrigger | null>;

const findOwnedTelegramTrigger: FindOwnedTelegramTrigger = async ({
  workflowId,
  triggerNodeId,
  userId,
}) => {
  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    select: {
      nodes: {
        where: { id: triggerNodeId },
        select: { id: true, type: true, data: true },
      },
    },
  });
  return workflow?.nodes[0] ?? null;
};

export const authorizeTelegramTrigger = async (
  input: {
    workflowId: string;
    triggerNodeId: string;
    userId: string;
  },
  lookup: FindOwnedTelegramTrigger = findOwnedTelegramTrigger,
) => {
  const trigger = await lookup(input);
  if (trigger?.type !== NodeType.TELEGRAM_TRIGGER) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "The Telegram trigger was not found.",
    });
  }
  return trigger;
};

const toPublicConfiguration = (configuration: {
  publicId: string;
  enabled: boolean;
  credentialId: string;
  lastRegisteredUrl: string | null;
  botId: string | null;
  botUsername: string | null;
  botFirstName: string | null;
  pendingUpdateCount: number;
  lastErrorMessage: string | null;
  lastReceivedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}) => ({
  webhookId: configuration.publicId,
  webhookUrl: `${getPublicApplicationUrl()}/api/webhooks/telegram/${configuration.publicId}`,
  connected: configuration.enabled,
  credentialId: configuration.credentialId,
  lastRegisteredUrl: configuration.lastRegisteredUrl,
  bot: configuration.botId
    ? {
        id: configuration.botId,
        username: configuration.botUsername,
        firstName: configuration.botFirstName,
      }
    : null,
  pendingUpdateCount: configuration.pendingUpdateCount,
  lastErrorMessage: configuration.lastErrorMessage,
  lastReceivedAt: configuration.lastReceivedAt,
  createdAt: configuration.createdAt,
  updatedAt: configuration.updatedAt,
});

const asSafeTrpcError = (error: unknown): never => {
  if (error instanceof TRPCError) {
    throw error;
  }
  if (error instanceof TelegramClientError) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: error.message,
    });
  }
  throw error;
};

const loadOwnedConfiguration = async (input: {
  workflowId: string;
  triggerNodeId: string;
  userId: string;
}) => {
  await authorizeTelegramTrigger(input);
  const configuration = await prisma.telegramWebhook.findFirst({
    where: {
      workflowId: input.workflowId,
      triggerNodeId: input.triggerNodeId,
      userId: input.userId,
    },
  });
  if (!configuration) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "The Telegram webhook is not configured.",
    });
  }
  return configuration;
};

const configureWebhook = async ({
  input,
  userId,
  requireExisting,
}: {
  input: z.infer<typeof configureTelegramWebhookSchema>;
  userId: string;
  requireExisting: boolean;
}) => {
  const trigger = await authorizeTelegramTrigger({ ...input, userId });
  const triggerData = telegramTriggerNodeDataSchema.safeParse(trigger.data);
  if (
    !triggerData.success ||
    triggerData.data.credentialId !== input.credentialId
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "Save the Telegram trigger with the selected credential before connecting its webhook.",
    });
  }

  const existing = await prisma.telegramWebhook.findFirst({
    where: {
      workflowId: input.workflowId,
      triggerNodeId: input.triggerNodeId,
      userId,
    },
  });
  if (requireExisting && !existing) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "The Telegram webhook is not configured.",
    });
  }

  const publicApplicationUrl = getPublicApplicationUrl();
  if (!publicApplicationUrl.startsWith("https://")) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "Telegram requires a public HTTPS application URL. Start npm run dev:all and try again.",
    });
  }

  try {
    const token = await resolveOwnedTelegramBotToken({
      credentialId: input.credentialId,
      userId,
    });
    const client = createTelegramClient(token);
    const bot = await client.getMe();
    const publicId = existing?.publicId ?? createId();
    const webhookUrl = `${publicApplicationUrl}/api/webhooks/telegram/${publicId}`;
    const secret = generateWebhookSecret();
    const secretHash = await hashWebhookSecret(secret);

    const pending = await prisma.telegramWebhook.upsert({
      where: {
        workflowId_triggerNodeId: {
          workflowId: input.workflowId,
          triggerNodeId: input.triggerNodeId,
        },
      },
      create: {
        publicId,
        secretHash,
        enabled: false,
        userId,
        workflowId: input.workflowId,
        triggerNodeId: input.triggerNodeId,
        credentialId: input.credentialId,
        botId: bot.id,
        botUsername: bot.username,
        botFirstName: bot.firstName,
      },
      update: {
        secretHash,
        enabled: false,
        credentialId: input.credentialId,
        botId: bot.id,
        botUsername: bot.username,
        botFirstName: bot.firstName,
        lastErrorMessage: null,
      },
    });

    await client.setWebhook({
      url: webhookUrl,
      secretToken: secret,
      allowedUpdates: ["message"],
    });

    const configured = await prisma.telegramWebhook.update({
      where: { id: pending.id, userId },
      data: {
        enabled: true,
        lastRegisteredUrl: webhookUrl,
        lastErrorMessage: null,
      },
    });
    return toPublicConfiguration(configured);
  } catch (error) {
    return asSafeTrpcError(error);
  }
};

export const telegramWebhooksRouter = createTRPCRouter({
  get: ProtectedProcedure.input(telegramWebhookIdentitySchema).query(
    async ({ ctx, input }) => {
      await authorizeTelegramTrigger({
        ...input,
        userId: ctx.auth.user.id,
      });
      const configuration = await prisma.telegramWebhook.findFirst({
        where: {
          workflowId: input.workflowId,
          triggerNodeId: input.triggerNodeId,
          userId: ctx.auth.user.id,
        },
      });
      return configuration ? toPublicConfiguration(configuration) : null;
    },
  ),
  connect: ProtectedProcedure.input(configureTelegramWebhookSchema).mutation(
    ({ ctx, input }) =>
      configureWebhook({
        input,
        userId: ctx.auth.user.id,
        requireExisting: false,
      }),
  ),
  update: ProtectedProcedure.input(configureTelegramWebhookSchema).mutation(
    ({ ctx, input }) =>
      configureWebhook({
        input,
        userId: ctx.auth.user.id,
        requireExisting: true,
      }),
  ),
  refreshStatus: ProtectedProcedure.input(
    telegramWebhookIdentitySchema,
  ).mutation(async ({ ctx, input }) => {
    const configuration = await loadOwnedConfiguration({
      ...input,
      userId: ctx.auth.user.id,
    });
    try {
      const token = await resolveOwnedTelegramBotToken({
        credentialId: configuration.credentialId,
        userId: ctx.auth.user.id,
      });
      const info = await createTelegramClient(token).getWebhookInfo();
      const updated = await prisma.telegramWebhook.update({
        where: { id: configuration.id, userId: ctx.auth.user.id },
        data: {
          enabled: Boolean(info.url),
          lastRegisteredUrl: info.url || null,
          pendingUpdateCount: info.pendingUpdateCount,
          lastErrorMessage: info.lastErrorMessage,
        },
      });
      return toPublicConfiguration(updated);
    } catch (error) {
      return asSafeTrpcError(error);
    }
  }),
  disconnect: ProtectedProcedure.input(telegramWebhookIdentitySchema).mutation(
    async ({ ctx, input }) => {
      const configuration = await loadOwnedConfiguration({
        ...input,
        userId: ctx.auth.user.id,
      });
      try {
        const token = await resolveOwnedTelegramBotToken({
          credentialId: configuration.credentialId,
          userId: ctx.auth.user.id,
        });
        await createTelegramClient(token).deleteWebhook();
        const updated = await prisma.telegramWebhook.update({
          where: { id: configuration.id, userId: ctx.auth.user.id },
          data: {
            enabled: false,
            lastRegisteredUrl: null,
            pendingUpdateCount: 0,
            lastErrorMessage: null,
          },
        });
        return toPublicConfiguration(updated);
      } catch (error) {
        return asSafeTrpcError(error);
      }
    },
  ),
});
