import { createId } from "@paralleldrive/cuid2";
import {
  hashWebhookValue,
  verifyWebhookSecret,
} from "@/features/webhooks/server/secret";
import { CredentialProvider, NodeType, Prisma } from "@/generated/prisma";
import { inngest, telegramUpdateReceivedEvent } from "@/inngest/client";
import prisma from "@/lib/db";
import {
  type NormalizedTelegramMessage,
  normalizeTelegramTextMessage,
  TELEGRAM_WEBHOOK_MAX_BYTES,
  telegramTriggerNodeDataSchema,
  telegramUpdateSchema,
} from "../schema";

export const TELEGRAM_WEBHOOK_ERROR_CODES = {
  unauthorized: "TELEGRAM_WEBHOOK_UNAUTHORIZED",
  disabled: "TELEGRAM_WEBHOOK_DISABLED",
  payloadInvalid: "TELEGRAM_PAYLOAD_INVALID",
  triggerNotFound: "TELEGRAM_TRIGGER_NOT_FOUND",
  triggerInactive: "TELEGRAM_TRIGGER_INACTIVE",
  credentialUnavailable: "TELEGRAM_CREDENTIAL_UNAVAILABLE",
  eventSendFailed: "TELEGRAM_EVENT_SEND_FAILED",
} as const;

type TelegramWebhookErrorCode =
  (typeof TELEGRAM_WEBHOOK_ERROR_CODES)[keyof typeof TELEGRAM_WEBHOOK_ERROR_CODES];

export class TelegramWebhookError extends Error {
  constructor(
    readonly code: TelegramWebhookErrorCode,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "TelegramWebhookError";
  }
}

const DUMMY_SECRET_HASH =
  "scrypt:AQEBAQEBAQEBAQEBAQEBAQ:JygtHTX88rBjNLx57Z7MYnJ5Q2_G0oAysd6Bj2Ahhfo";

export const readLimitedTelegramBody = async (
  request: Request,
  maxBytes = TELEGRAM_WEBHOOK_MAX_BYTES,
) => {
  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.payloadInvalid,
      413,
      "The webhook payload is too large.",
    );
  }

  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let body = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    bytesRead += value.byteLength;
    if (bytesRead > maxBytes) {
      await reader.cancel();
      throw new TelegramWebhookError(
        TELEGRAM_WEBHOOK_ERROR_CODES.payloadInvalid,
        413,
        "The webhook payload is too large.",
      );
    }
    body += decoder.decode(value, { stream: true });
  }

  return body + decoder.decode();
};

const parseJson = (rawBody: string) => {
  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.payloadInvalid,
      400,
      "The webhook payload is invalid.",
    );
  }
};

export type TelegramWebhookConfigurationRecord = {
  id: string;
  publicId: string;
  secretHash: string;
  enabled: boolean;
  userId: string;
  workflowId: string;
  triggerNodeId: string;
  credentialId: string;
  credential: {
    id: string;
    userId: string;
    provider: CredentialProvider;
  };
  workflow: {
    id: string;
    userId: string;
    isActive: boolean;
    nodes: Array<{
      id: string;
      type: NodeType;
      data: Prisma.JsonValue;
    }>;
  };
};

export type TelegramWebhookDeliveryRecord = {
  id: string;
  payloadHash: string;
  inngestEventId: string;
  queuedAt: Date | null;
};

export type TelegramWebhookRepository = {
  findConfiguration: (
    publicId: string,
  ) => Promise<TelegramWebhookConfigurationRecord | null>;
  findOrCreateDelivery: (input: {
    telegramWebhookId: string;
    updateId: string;
    payload: NormalizedTelegramMessage;
    payloadHash: string;
  }) => Promise<TelegramWebhookDeliveryRecord>;
  touchConfiguration: (configurationId: string) => Promise<void>;
  markAttempt: (deliveryId: string) => Promise<void>;
  markSendFailed: (deliveryId: string) => Promise<void>;
  markQueued: (deliveryId: string, configurationId: string) => Promise<void>;
};

const telegramWebhookRepository: TelegramWebhookRepository = {
  findConfiguration: (publicId) =>
    prisma.telegramWebhook.findUnique({
      where: { publicId },
      include: {
        credential: {
          select: { id: true, userId: true, provider: true },
        },
        workflow: {
          select: {
            id: true,
            userId: true,
            isActive: true,
            nodes: { select: { id: true, type: true, data: true } },
          },
        },
      },
    }),
  async findOrCreateDelivery(input) {
    try {
      return await prisma.telegramWebhookUpdate.create({
        data: {
          telegramWebhookId: input.telegramWebhookId,
          updateId: input.updateId,
          payload: input.payload as Prisma.InputJsonValue,
          payloadHash: input.payloadHash,
          inngestEventId: createId(),
        },
      });
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2002"
      ) {
        throw error;
      }

      return prisma.telegramWebhookUpdate.findUniqueOrThrow({
        where: {
          telegramWebhookId_updateId: {
            telegramWebhookId: input.telegramWebhookId,
            updateId: input.updateId,
          },
        },
      });
    }
  },
  async touchConfiguration(configurationId) {
    await prisma.telegramWebhook.update({
      where: { id: configurationId },
      data: { lastReceivedAt: new Date() },
    });
  },
  async markAttempt(deliveryId) {
    await prisma.telegramWebhookUpdate.update({
      where: { id: deliveryId },
      data: { lastAttemptAt: new Date(), errorCode: null },
    });
  },
  async markSendFailed(deliveryId) {
    await prisma.telegramWebhookUpdate.update({
      where: { id: deliveryId },
      data: { errorCode: TELEGRAM_WEBHOOK_ERROR_CODES.eventSendFailed },
    });
  },
  async markQueued(deliveryId, configurationId) {
    await prisma.$transaction([
      prisma.telegramWebhookUpdate.update({
        where: { id: deliveryId },
        data: { queuedAt: new Date(), errorCode: null },
      }),
      prisma.telegramWebhook.update({
        where: { id: configurationId },
        data: { lastReceivedAt: new Date() },
      }),
    ]);
  },
};

export type QueueTelegramEvent = (input: {
  eventId: string;
  data: {
    deliveryId: string;
    workflowId: string;
    triggerNodeId: string;
  };
}) => Promise<void>;

const queueTelegramEvent: QueueTelegramEvent = async ({ eventId, data }) => {
  await inngest.send(telegramUpdateReceivedEvent.create(data, { id: eventId }));
};

export const processTelegramWebhook = async ({
  webhookId,
  secret,
  rawBody,
  queueEvent = queueTelegramEvent,
  repository = telegramWebhookRepository,
}: {
  webhookId: string;
  secret: string | null;
  rawBody: string;
  queueEvent?: QueueTelegramEvent;
  repository?: TelegramWebhookRepository;
}) => {
  const configuration = await repository.findConfiguration(webhookId);
  if (!configuration) {
    await verifyWebhookSecret(secret ?? "", DUMMY_SECRET_HASH);
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.unauthorized,
      401,
      "The webhook credentials are invalid.",
    );
  }

  const authenticated =
    typeof secret === "string" &&
    secret.length <= 256 &&
    (await verifyWebhookSecret(secret, configuration.secretHash));
  if (!authenticated) {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.unauthorized,
      401,
      "The webhook credentials are invalid.",
    );
  }

  if (!configuration.enabled) {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.disabled,
      410,
      "The Telegram webhook is disabled.",
    );
  }

  if (
    !configuration.workflow.isActive ||
    configuration.workflow.userId !== configuration.userId
  ) {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.triggerInactive,
      409,
      "The Telegram trigger is inactive.",
    );
  }

  const trigger = configuration.workflow.nodes.find(
    (node) => node.id === configuration.triggerNodeId,
  );
  if (!trigger || trigger.type !== NodeType.TELEGRAM_TRIGGER) {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.triggerNotFound,
      410,
      "The Telegram trigger was not found.",
    );
  }

  const nodeData = telegramTriggerNodeDataSchema.safeParse(trigger.data);
  if (
    !nodeData.success ||
    nodeData.data.credentialId !== configuration.credentialId ||
    configuration.credential.userId !== configuration.userId ||
    configuration.credential.provider !== CredentialProvider.TELEGRAM_BOT
  ) {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.credentialUnavailable,
      409,
      "The Telegram credential is unavailable.",
    );
  }

  const parsedUpdate = telegramUpdateSchema.safeParse(parseJson(rawBody));
  if (!parsedUpdate.success) {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.payloadInvalid,
      400,
      "The webhook payload is invalid.",
    );
  }
  const normalized = normalizeTelegramTextMessage(parsedUpdate.data);
  if (!normalized) {
    await repository.touchConfiguration(configuration.id);
    return { accepted: false as const, ignored: true as const };
  }

  const payloadHash = hashWebhookValue(JSON.stringify(normalized));
  const delivery = await repository.findOrCreateDelivery({
    telegramWebhookId: configuration.id,
    updateId: normalized.updateId,
    payload: normalized,
    payloadHash,
  });

  if (delivery.payloadHash !== payloadHash) {
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.payloadInvalid,
      409,
      "The update ID has already been used with a different payload.",
    );
  }

  if (delivery.queuedAt) {
    await repository.touchConfiguration(configuration.id);
    return { accepted: false as const, duplicate: true as const };
  }

  await repository.markAttempt(delivery.id);
  try {
    await queueEvent({
      eventId: delivery.inngestEventId,
      data: {
        deliveryId: delivery.id,
        workflowId: configuration.workflowId,
        triggerNodeId: configuration.triggerNodeId,
      },
    });
  } catch {
    await repository.markSendFailed(delivery.id);
    throw new TelegramWebhookError(
      TELEGRAM_WEBHOOK_ERROR_CODES.eventSendFailed,
      503,
      "The webhook event could not be queued.",
    );
  }

  await repository.markQueued(delivery.id, configuration.id);
  return { accepted: true as const };
};
