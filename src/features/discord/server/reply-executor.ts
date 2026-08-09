import { createHash } from "node:crypto";
import { suppressTracing } from "@sentry/nextjs";
import { decryptCredentialSecret } from "@/features/credentials/server/encryption";
import type {
  NodeExecutor,
  NodeExecutorContext,
} from "@/features/workflow/server/executor-registry";
import { resolveWorkflowVariables } from "@/features/workflow/server/resolve-workflow-variables";
import { CredentialProvider, type Prisma } from "@/generated/prisma";
import prisma from "@/lib/db";
import {
  normalizedDiscordInteractionSchema,
  parseDiscordAppCredential,
  sendDiscordReplyNodeDataSchema,
} from "../schema";
import { decryptDiscordInteractionToken } from "./interaction-token";

export const DISCORD_REPLY_MAX_LENGTH = 2_000;

export const DISCORD_REPLY_ERROR_CODES = {
  deliveryUnavailable: "DISCORD_REPLY_DELIVERY_UNAVAILABLE",
  credentialUnavailable: "DISCORD_REPLY_CREDENTIAL_UNAVAILABLE",
  tokenUnavailable: "DISCORD_REPLY_TOKEN_UNAVAILABLE",
  tokenExpired: "DISCORD_REPLY_TOKEN_EXPIRED",
  applicationMismatch: "DISCORD_REPLY_APPLICATION_MISMATCH",
  replyTooLong: "DISCORD_REPLY_TOO_LONG",
  requestRejected: "DISCORD_REPLY_REQUEST_REJECTED",
  requestFailed: "DISCORD_REPLY_REQUEST_FAILED",
} as const;

type DiscordReplyErrorCode =
  (typeof DISCORD_REPLY_ERROR_CODES)[keyof typeof DISCORD_REPLY_ERROR_CODES];

class DiscordReplyError extends Error {
  constructor(
    readonly code: DiscordReplyErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "DiscordReplyError";
  }
}

export type DiscordReplyExecutionRecord = {
  workflowId: string;
  delivery: {
    id: string;
    payload: Prisma.JsonValue;
    encryptedInteractionToken: string | null;
    encryptionKeyVersion: number | null;
    tokenExpiresAt: Date;
    endpoint: {
      userId: string;
      workflowId: string;
      credentialId: string;
      credential: {
        id: string;
        userId: string;
        provider: CredentialProvider;
        encryptedSecret: string;
        encryptionKeyVersion: number;
      };
    };
  } | null;
};

export type DiscordReplyRepository = {
  findExecution: (input: {
    executionId: string;
    userId: string;
  }) => Promise<DiscordReplyExecutionRecord | null>;
  markAttempt: (deliveryId: string, attemptedAt: Date) => Promise<void>;
  markResponded: (input: {
    deliveryId: string;
    respondedAt: Date;
    responseMessageId: string | null;
    responseContentHash: string;
  }) => Promise<void>;
  markFailed: (input: {
    deliveryId: string;
    failedAt: Date;
    errorCode: DiscordReplyErrorCode;
  }) => Promise<void>;
};

export const discordReplyRepository: DiscordReplyRepository = {
  findExecution: ({ executionId, userId }) =>
    prisma.workflowExecution
      .findFirst({
        where: { id: executionId, userId },
        select: {
          workflowId: true,
          discordInteraction: {
            select: {
              id: true,
              payload: true,
              encryptedInteractionToken: true,
              encryptionKeyVersion: true,
              tokenExpiresAt: true,
              endpoint: {
                select: {
                  userId: true,
                  workflowId: true,
                  credentialId: true,
                  credential: {
                    select: {
                      id: true,
                      userId: true,
                      provider: true,
                      encryptedSecret: true,
                      encryptionKeyVersion: true,
                    },
                  },
                },
              },
            },
          },
        },
      })
      .then((execution) =>
        execution
          ? {
              workflowId: execution.workflowId,
              delivery: execution.discordInteraction,
            }
          : null,
      ),
  async markAttempt(deliveryId, attemptedAt) {
    await prisma.discordInteractionDelivery.update({
      where: { id: deliveryId },
      data: {
        lastAttemptAt: attemptedAt,
        failedAt: null,
        errorCode: null,
      },
    });
  },
  async markResponded(input) {
    await prisma.discordInteractionDelivery.update({
      where: { id: input.deliveryId },
      data: {
        respondedAt: input.respondedAt,
        responseMessageId: input.responseMessageId,
        responseContentHash: input.responseContentHash,
        failedAt: null,
        errorCode: null,
      },
    });
  },
  async markFailed(input) {
    await prisma.discordInteractionDelivery.update({
      where: { id: input.deliveryId },
      data: {
        failedAt: input.failedAt,
        errorCode: input.errorCode,
      },
    });
  },
};

export type DiscordReplyDependencies = {
  repository: DiscordReplyRepository;
  decryptToken: typeof decryptDiscordInteractionToken;
  decryptCredential: typeof decryptCredentialSecret;
  fetch: typeof fetch;
  now: () => Date;
};

const discordReplyError = (code: DiscordReplyErrorCode, message: string) =>
  new DiscordReplyError(code, message);

const readDiscordMessageId = async (response: Response) => {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return null;
  }

  if (
    typeof body === "object" &&
    body !== null &&
    "id" in body &&
    typeof body.id === "string" &&
    /^\d{1,20}$/u.test(body.id)
  ) {
    return body.id;
  }

  return null;
};

const readDiscordErrorDetails = async (
  response: Response,
  interactionToken: string,
) => {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return { code: null, message: null };
  }

  if (typeof body !== "object" || body === null) {
    return { code: null, message: null };
  }

  const code =
    "code" in body &&
    typeof body.code === "number" &&
    Number.isSafeInteger(body.code)
      ? body.code
      : null;
  let message: string | null = null;
  if ("message" in body && typeof body.message === "string") {
    const normalized = body.message
      .replace(/\p{Cc}/gu, " ")
      .replace(/\s+/gu, " ")
      .trim()
      .slice(0, 160);
    if (
      normalized &&
      !normalized.includes(interactionToken) &&
      !/https?:\/\/|\/webhooks\//iu.test(normalized)
    ) {
      message = normalized;
    }
  }

  return { code, message };
};

export const executeSendDiscordReplyWithDependencies = async (
  context: NodeExecutorContext,
  dependencies: DiscordReplyDependencies,
) => {
  const resolved = resolveWorkflowVariables(
    context.node.id,
    context.node.data,
    context.upstreamResults,
    {
      nodeName: context.node.name ?? context.node.type,
      executionId: context.executionId,
      variableDefinitions: context.variableDefinitions,
    },
  );
  const parsed = sendDiscordReplyNodeDataSchema.safeParse(resolved);
  if (!parsed.success) {
    throw new Error(
      `Send Discord Reply node ${context.node.id}: ${
        parsed.error.issues[0]?.message ?? "Settings are invalid."
      }`,
    );
  }

  const text = parsed.data.text.trim();
  if (!context.executionId || !context.userId) {
    throw new Error(
      `Send Discord Reply node ${context.node.id}: Discord interaction delivery is unavailable.`,
    );
  }

  let deliveryId: string | undefined;
  let interactionToken: string | undefined;

  try {
    const execution = await dependencies.repository.findExecution({
      executionId: context.executionId,
      userId: context.userId,
    });
    const delivery = execution?.delivery;
    if (!execution || !delivery) {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.deliveryUnavailable,
        "Discord interaction delivery is unavailable.",
      );
    }
    deliveryId = delivery.id;

    if ([...text].length > DISCORD_REPLY_MAX_LENGTH) {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.replyTooLong,
        `Reply must be ${DISCORD_REPLY_MAX_LENGTH.toLocaleString("en-US")} characters or fewer.`,
      );
    }

    const endpoint = delivery.endpoint;
    const credential = endpoint.credential;
    if (
      endpoint.userId !== context.userId ||
      endpoint.workflowId !== execution.workflowId ||
      credential.id !== endpoint.credentialId ||
      credential.userId !== context.userId ||
      credential.provider !== CredentialProvider.DISCORD_APP
    ) {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.credentialUnavailable,
        "Discord interaction credential is unavailable.",
      );
    }

    const currentTime = dependencies.now();
    if (delivery.tokenExpiresAt.getTime() <= currentTime.getTime()) {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.tokenExpired,
        "Discord interaction token has expired.",
      );
    }
    if (
      !delivery.encryptedInteractionToken ||
      delivery.encryptionKeyVersion === null
    ) {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.tokenUnavailable,
        "Discord interaction token is unavailable.",
      );
    }

    let applicationId: string;
    try {
      const appCredential = parseDiscordAppCredential(
        dependencies.decryptCredential({
          encryptedSecret: credential.encryptedSecret,
          encryptionKeyVersion: credential.encryptionKeyVersion,
        }),
      );
      applicationId = appCredential.applicationId;
    } catch {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.credentialUnavailable,
        "Discord interaction credential is unavailable.",
      );
    }

    const interaction = normalizedDiscordInteractionSchema.safeParse(
      delivery.payload,
    );
    if (
      !interaction.success ||
      interaction.data.applicationId !== applicationId
    ) {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.applicationMismatch,
        "Discord interaction application does not match its credential.",
      );
    }

    try {
      interactionToken = dependencies.decryptToken({
        encryptedInteractionToken: delivery.encryptedInteractionToken,
        encryptionKeyVersion: delivery.encryptionKeyVersion,
      });
    } catch {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.tokenUnavailable,
        "Discord interaction token is unavailable.",
      );
    }
    if (!interactionToken) {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.tokenUnavailable,
        "Discord interaction token is unavailable.",
      );
    }

    await dependencies.repository.markAttempt(delivery.id, currentTime);

    let response: Response;
    try {
      response = await dependencies.fetch(
        `https://discord.com/api/v10/webhooks/${encodeURIComponent(applicationId)}/${encodeURIComponent(interactionToken)}/messages/@original`,
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            content: text,
            allowed_mentions: { parse: [] },
          }),
        },
      );
    } catch {
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.requestFailed,
        "Discord interaction reply could not be sent.",
      );
    }

    if (!response.ok) {
      const discordError = await readDiscordErrorDetails(
        response,
        interactionToken,
      );
      const discordDescription =
        discordError.code === null
          ? ""
          : `, Discord code ${discordError.code}${
              discordError.message ? `: ${discordError.message}` : ""
            }`;
      throw discordReplyError(
        DISCORD_REPLY_ERROR_CODES.requestRejected,
        `Discord rejected the interaction reply (HTTP ${response.status}${discordDescription}).`,
      );
    }

    const responseMessageId = await readDiscordMessageId(response);
    const respondedAt = dependencies.now();
    await dependencies.repository.markResponded({
      deliveryId: delivery.id,
      respondedAt,
      responseMessageId,
      responseContentHash: createHash("sha256").update(text).digest("hex"),
    });

    return {
      status: "responded",
      messageId: responseMessageId,
      text,
      respondedAt: respondedAt.toISOString(),
    };
  } catch (error) {
    const safeError =
      error instanceof DiscordReplyError
        ? error
        : new DiscordReplyError(
            DISCORD_REPLY_ERROR_CODES.requestFailed,
            "Discord interaction reply could not be sent.",
          );

    if (deliveryId) {
      try {
        await dependencies.repository.markFailed({
          deliveryId,
          failedAt: dependencies.now(),
          errorCode: safeError.code,
        });
      } catch {
        // Preserve the bounded executor error if delivery status persistence fails.
      }
    }

    throw new Error(
      `Send Discord Reply node ${context.node.id}: ${safeError.message}`,
    );
  } finally {
    interactionToken = undefined;
  }
};

export const executeSendDiscordReply: NodeExecutor = (context) =>
  executeSendDiscordReplyWithDependencies(context, {
    repository: discordReplyRepository,
    decryptToken: decryptDiscordInteractionToken,
    decryptCredential: decryptCredentialSecret,
    fetch: (input, init) => suppressTracing(() => fetch(input, init)),
    now: () => new Date(),
  });
