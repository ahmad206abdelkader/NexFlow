import { createHash, createPublicKey, verify } from "node:crypto";
import { createId } from "@paralleldrive/cuid2";
import { z } from "zod";
import {
  decryptCredentialSecret,
  type EncryptedCredentialSecret,
} from "@/features/credentials/server/encryption";
import { CredentialProvider, NodeType, Prisma } from "@/generated/prisma";
import { discordInteractionReceivedEvent, inngest } from "@/inngest/client";
import prisma from "@/lib/db";
import {
  type DiscordAppCredential,
  discordTriggerNodeDataSchema,
  type NormalizedDiscordInteraction,
  normalizedDiscordInteractionSchema,
  parseDiscordAppCredential,
} from "../schema";
import {
  type EncryptedDiscordInteractionToken,
  encryptDiscordInteractionToken,
} from "./interaction-token";
import {
  type DiscordVerificationEndpointRecord,
  getCachedDiscordVerificationEndpoint,
  refreshDiscordVerificationEndpoint,
} from "./verification-cache";

export const DISCORD_INTERACTION_MAX_BYTES = 1_000_000;
const DISCORD_INTERACTION_TOKEN_TTL_MS = 15 * 60 * 1_000;
const DISCORD_EPOCH_MS = BigInt("1420070400000");
const MAX_DISCORD_SNOWFLAKE = (BigInt(1) << BigInt(64)) - BigInt(1);
const ED25519_SPKI_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

export const DISCORD_INTERACTION_ERROR_CODES = {
  unauthorized: "DISCORD_INTERACTION_UNAUTHORIZED",
  payloadInvalid: "DISCORD_INTERACTION_PAYLOAD_INVALID",
  triggerInactive: "DISCORD_TRIGGER_INACTIVE",
  triggerNotFound: "DISCORD_TRIGGER_NOT_FOUND",
  credentialUnavailable: "DISCORD_CREDENTIAL_UNAVAILABLE",
  commandUnsupported: "DISCORD_COMMAND_UNSUPPORTED",
  eventSendFailed: "DISCORD_EVENT_SEND_FAILED",
} as const;

type DiscordInteractionErrorCode =
  (typeof DISCORD_INTERACTION_ERROR_CODES)[keyof typeof DISCORD_INTERACTION_ERROR_CODES];

export class DiscordInteractionError extends Error {
  constructor(
    readonly code: DiscordInteractionErrorCode,
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "DiscordInteractionError";
  }
}

const invalidPayload = () =>
  new DiscordInteractionError(
    DISCORD_INTERACTION_ERROR_CODES.payloadInvalid,
    400,
    "The Discord interaction payload is invalid.",
  );

export const getDiscordInteractionTokenExpiresAt = (interactionId: string) => {
  if (!/^\d{1,20}$/u.test(interactionId)) {
    throw invalidPayload();
  }

  const snowflake = BigInt(interactionId);
  if (snowflake > MAX_DISCORD_SNOWFLAKE) {
    throw invalidPayload();
  }

  const createdAtMs = Number((snowflake >> BigInt(22)) + DISCORD_EPOCH_MS);
  const tokenExpiresAt = new Date(
    createdAtMs + DISCORD_INTERACTION_TOKEN_TTL_MS,
  );
  if (Number.isNaN(tokenExpiresAt.getTime())) {
    throw invalidPayload();
  }

  return tokenExpiresAt;
};

export const readDiscordInteractionBody = async (
  request: Request,
  maxBytes = DISCORD_INTERACTION_MAX_BYTES,
): Promise<Uint8Array> => {
  const contentLength = request.headers.get("content-length");
  if (
    contentLength &&
    (!/^\d+$/u.test(contentLength) || Number(contentLength) > maxBytes)
  ) {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.payloadInvalid,
      413,
      "The Discord interaction payload is too large.",
    );
  }

  if (!request.body) {
    return new Uint8Array();
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytesRead = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    bytesRead += value.byteLength;
    if (bytesRead > maxBytes) {
      await reader.cancel();
      throw new DiscordInteractionError(
        DISCORD_INTERACTION_ERROR_CODES.payloadInvalid,
        413,
        "The Discord interaction payload is too large.",
      );
    }
    chunks.push(value);
  }

  return Buffer.concat(
    chunks.map((chunk) => Buffer.from(chunk)),
    bytesRead,
  );
};

export const verifyDiscordInteractionSignature = ({
  publicKey,
  signature,
  timestamp,
  rawBody,
}: {
  publicKey: string;
  signature: string | null;
  timestamp: string | null;
  rawBody: Uint8Array;
}) => {
  if (
    !signature ||
    !timestamp ||
    !/^[0-9a-fA-F]{128}$/u.test(signature) ||
    !/^[0-9a-fA-F]{64}$/u.test(publicKey)
  ) {
    return false;
  }

  try {
    const key = createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(publicKey, "hex")]),
      format: "der",
      type: "spki",
    });
    const message = Buffer.concat([
      Buffer.from(timestamp, "utf8"),
      Buffer.from(rawBody),
    ]);
    return verify(null, message, key, Buffer.from(signature, "hex"));
  } catch {
    return false;
  }
};

const discordPingSchema = z.object({ type: z.literal(1) });
const discordUserSchema = z.object({
  id: z.string().min(1).max(32),
  username: z.string().max(64),
  global_name: z.string().max(64).nullish(),
});
const discordCommandInteractionSchema = z.object({
  id: z.string().min(1).max(32),
  application_id: z.string().min(1).max(32),
  type: z.literal(2),
  token: z.string().min(1).max(2_048),
  guild_id: z.string().max(32).nullish(),
  channel_id: z.string().max(32).nullish(),
  locale: z.string().max(35).nullish(),
  guild_locale: z.string().max(35).nullish(),
  user: discordUserSchema.optional(),
  member: z.object({ user: discordUserSchema }).optional(),
  data: z.object({
    id: z.string().min(1).max(32),
    name: z.string().min(1).max(32),
    type: z.literal(1).optional(),
    options: z
      .array(
        z.object({
          name: z.string().min(1).max(32),
          type: z.number().int(),
          value: z.string().max(6_000),
        }),
      )
      .optional(),
  }),
});

const parseJson = (rawBody: Uint8Array) => {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(rawBody);
    return JSON.parse(text) as unknown;
  } catch {
    throw invalidPayload();
  }
};

const normalizeCommand = (
  value: z.infer<typeof discordCommandInteractionSchema>,
): NormalizedDiscordInteraction => {
  const user = value.member?.user ?? value.user;
  if (!user) {
    throw invalidPayload();
  }

  const options = Object.fromEntries(
    (value.data.options ?? []).map((option) => [option.name, option.value]),
  );
  if (typeof options.message !== "string") {
    throw invalidPayload();
  }

  return normalizedDiscordInteractionSchema.parse({
    interactionId: value.id,
    applicationId: value.application_id,
    command: {
      id: value.data.id,
      name: value.data.name,
      type: "CHAT_INPUT",
      options,
    },
    context: {
      guildId: value.guild_id ?? null,
      channelId: value.channel_id ?? null,
      locale: value.locale ?? null,
      guildLocale: value.guild_locale ?? null,
    },
    user: {
      id: user.id,
      username: user.username,
      globalName: user.global_name ?? null,
    },
  });
};

export type DiscordEndpointRecord = {
  id: string;
  publicId: string;
  enabled: boolean;
  commandName: string;
  userId: string;
  workflowId: string;
  triggerNodeId: string;
  credentialId: string;
  credential: {
    id: string;
    userId: string;
    provider: CredentialProvider;
    encryptedSecret: string;
    encryptionKeyVersion: number;
  };
  workflow: {
    id: string;
    userId: string;
    isActive: boolean;
    nodes: Array<{ id: string; type: NodeType; data: Prisma.JsonValue }>;
  };
};

export type DiscordDeliveryRecord = {
  id: string;
  payloadHash: string;
  inngestEventId: string;
  queuedAt: Date | null;
};

export type DiscordInteractionRepository = {
  findVerificationEndpoint: (
    publicId: string,
  ) => Promise<DiscordVerificationEndpointRecord | null>;
  refreshVerificationEndpoint: (
    publicId: string,
  ) => Promise<DiscordVerificationEndpointRecord | null>;
  findEndpoint: (endpointId: string) => Promise<DiscordEndpointRecord | null>;
  findOrCreateDelivery: (input: {
    endpointId: string;
    interactionId: string;
    payload: NormalizedDiscordInteraction;
    payloadHash: string;
    encryptedToken: EncryptedDiscordInteractionToken;
    tokenExpiresAt: Date;
  }) => Promise<DiscordDeliveryRecord>;
  markVerified: (endpointId: string) => Promise<void>;
  touchEndpoint: (endpointId: string) => Promise<void>;
  markAttempt: (deliveryId: string) => Promise<void>;
  markSendFailed: (deliveryId: string) => Promise<void>;
  markQueued: (deliveryId: string, endpointId: string) => Promise<void>;
};

export const discordInteractionRepository: DiscordInteractionRepository = {
  findVerificationEndpoint: async (publicId) =>
    getCachedDiscordVerificationEndpoint(publicId) ??
    refreshDiscordVerificationEndpoint(publicId),
  refreshVerificationEndpoint: refreshDiscordVerificationEndpoint,
  findEndpoint: (endpointId) =>
    prisma.discordInteractionEndpoint.findUnique({
      where: { id: endpointId },
      include: {
        credential: true,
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
      return await prisma.discordInteractionDelivery.create({
        data: {
          endpointId: input.endpointId,
          interactionId: input.interactionId,
          payload: input.payload as unknown as Prisma.InputJsonValue,
          payloadHash: input.payloadHash,
          ...input.encryptedToken,
          tokenExpiresAt: input.tokenExpiresAt,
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
      return prisma.discordInteractionDelivery.findUniqueOrThrow({
        where: {
          endpointId_interactionId: {
            endpointId: input.endpointId,
            interactionId: input.interactionId,
          },
        },
      });
    }
  },
  async markVerified(endpointId) {
    await prisma.discordInteractionEndpoint.update({
      where: { id: endpointId },
      data: { lastVerifiedAt: new Date() },
    });
  },
  async touchEndpoint(endpointId) {
    await prisma.discordInteractionEndpoint.update({
      where: { id: endpointId },
      data: { lastReceivedAt: new Date() },
    });
  },
  async markAttempt(deliveryId) {
    await prisma.discordInteractionDelivery.update({
      where: { id: deliveryId },
      data: { lastAttemptAt: new Date(), errorCode: null },
    });
  },
  async markSendFailed(deliveryId) {
    await prisma.discordInteractionDelivery.update({
      where: { id: deliveryId },
      data: { errorCode: DISCORD_INTERACTION_ERROR_CODES.eventSendFailed },
    });
  },
  async markQueued(deliveryId, endpointId) {
    await prisma.$transaction([
      prisma.discordInteractionDelivery.update({
        where: { id: deliveryId },
        data: { queuedAt: new Date(), errorCode: null },
      }),
      prisma.discordInteractionEndpoint.update({
        where: { id: endpointId },
        data: { lastReceivedAt: new Date() },
      }),
    ]);
  },
};

export type QueueDiscordInteraction = (input: {
  eventId: string;
  data: { deliveryId: string; workflowId: string; triggerNodeId: string };
}) => Promise<void>;

const queueDiscordInteraction: QueueDiscordInteraction = async ({
  eventId,
  data,
}) => {
  await inngest.send(
    discordInteractionReceivedEvent.create(data, { id: eventId }),
  );
};

export type DiscordInteractionAfterResponseAction =
  | {
      kind: "mark-verified";
      endpointId: string;
    }
  | {
      kind: "touch-endpoint";
      endpointId: string;
    }
  | {
      kind: "persist-and-dispatch";
      endpointId: string;
      credentialId: string;
      commandName: string;
      payload: NormalizedDiscordInteraction;
      payloadHash: string;
      encryptedToken: EncryptedDiscordInteractionToken;
      tokenExpiresAt: Date;
      applicationId: string;
      publicKey: string;
    };

export const runDiscordInteractionAfterResponse = async (
  action: DiscordInteractionAfterResponseAction,
  dependencies: {
    queueEvent?: QueueDiscordInteraction;
    repository?: DiscordInteractionRepository;
    decryptCredential?: typeof decryptCredentialSecret;
  } = {},
) => {
  const repository = dependencies.repository ?? discordInteractionRepository;
  const decryptCredential =
    dependencies.decryptCredential ?? decryptCredentialSecret;

  if (action.kind === "mark-verified") {
    await repository.markVerified(action.endpointId);
    return;
  }

  if (action.kind === "touch-endpoint") {
    await repository.touchEndpoint(action.endpointId);
    return;
  }

  const endpoint = await repository.findEndpoint(action.endpointId);
  const trigger = endpoint?.workflow.nodes.find(
    (node) => node.id === endpoint.triggerNodeId,
  );
  const nodeData = trigger
    ? discordTriggerNodeDataSchema.safeParse(trigger.data)
    : null;
  if (
    !endpoint ||
    !endpoint.enabled ||
    !endpoint.workflow.isActive ||
    endpoint.workflow.userId !== endpoint.userId ||
    endpoint.credentialId !== action.credentialId ||
    endpoint.credential.id !== endpoint.credentialId ||
    endpoint.credential.userId !== endpoint.userId ||
    endpoint.credential.provider !== CredentialProvider.DISCORD_APP ||
    !trigger ||
    trigger.type !== NodeType.DISCORD_TRIGGER ||
    !nodeData?.success ||
    nodeData.data.credentialId !== endpoint.credentialId ||
    nodeData.data.commandName !== action.commandName
  ) {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.triggerInactive,
      409,
      "The Discord trigger is inactive.",
    );
  }

  let currentAppCredential: DiscordAppCredential;
  try {
    currentAppCredential = parseDiscordAppCredential(
      decryptCredential({
        encryptedSecret: endpoint.credential.encryptedSecret,
        encryptionKeyVersion: endpoint.credential.encryptionKeyVersion,
      }),
    );
  } catch {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.credentialUnavailable,
      409,
      "The Discord credential is unavailable.",
    );
  }
  if (
    currentAppCredential.applicationId !== action.applicationId ||
    currentAppCredential.publicKey !== action.publicKey
  ) {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.credentialUnavailable,
      409,
      "The Discord credential is unavailable.",
    );
  }

  const delivery = await repository.findOrCreateDelivery({
    endpointId: endpoint.id,
    interactionId: action.payload.interactionId,
    payload: action.payload,
    payloadHash: action.payloadHash,
    encryptedToken: action.encryptedToken,
    tokenExpiresAt: action.tokenExpiresAt,
  });
  if (delivery.payloadHash !== action.payloadHash) {
    throw invalidPayload();
  }
  if (delivery.queuedAt) {
    await repository.touchEndpoint(endpoint.id);
    return;
  }

  await repository.markAttempt(delivery.id);
  try {
    await (dependencies.queueEvent ?? queueDiscordInteraction)({
      eventId: delivery.inngestEventId,
      data: {
        deliveryId: delivery.id,
        workflowId: endpoint.workflowId,
        triggerNodeId: endpoint.triggerNodeId,
      },
    });
  } catch {
    await repository.markSendFailed(delivery.id);
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.eventSendFailed,
      503,
      "The Discord interaction could not be queued.",
    );
  }

  await repository.markQueued(delivery.id, endpoint.id);
};

export const processDiscordInteraction = async ({
  webhookId,
  signature,
  timestamp,
  rawBody,
  decrypt = decryptCredentialSecret,
  encryptToken = encryptDiscordInteractionToken,
  repository = discordInteractionRepository,
}: {
  webhookId: string;
  signature: string | null;
  timestamp: string | null;
  rawBody: Uint8Array;
  decrypt?: (value: EncryptedCredentialSecret) => string;
  encryptToken?: (token: string) => EncryptedDiscordInteractionToken;
  repository?: DiscordInteractionRepository;
}) => {
  let endpoint = await repository.findVerificationEndpoint(webhookId);
  if (!endpoint) {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.unauthorized,
      401,
      "The Discord interaction signature is invalid.",
    );
  }
  if (
    endpoint.credential.id !== endpoint.credentialId ||
    endpoint.credential.userId !== endpoint.userId ||
    endpoint.credential.provider !== CredentialProvider.DISCORD_APP
  ) {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.credentialUnavailable,
      409,
      "The Discord credential is unavailable.",
    );
  }

  let appCredential: DiscordAppCredential;
  try {
    appCredential = parseDiscordAppCredential(
      decrypt({
        encryptedSecret: endpoint.credential.encryptedSecret,
        encryptionKeyVersion: endpoint.credential.encryptionKeyVersion,
      }),
    );
  } catch {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.credentialUnavailable,
      409,
      "The Discord credential is unavailable.",
    );
  }

  let signatureVerified = verifyDiscordInteractionSignature({
    publicKey: appCredential.publicKey,
    signature,
    timestamp,
    rawBody,
  });
  if (!signatureVerified) {
    const refreshedEndpoint =
      await repository.refreshVerificationEndpoint(webhookId);
    if (refreshedEndpoint) {
      endpoint = refreshedEndpoint;
      try {
        appCredential = parseDiscordAppCredential(
          decrypt({
            encryptedSecret: endpoint.credential.encryptedSecret,
            encryptionKeyVersion: endpoint.credential.encryptionKeyVersion,
          }),
        );
        signatureVerified = verifyDiscordInteractionSignature({
          publicKey: appCredential.publicKey,
          signature,
          timestamp,
          rawBody,
        });
      } catch {
        signatureVerified = false;
      }
    }
  }

  if (!signatureVerified) {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.unauthorized,
      401,
      "The Discord interaction signature is invalid.",
    );
  }

  const value = parseJson(rawBody);
  if (discordPingSchema.safeParse(value).success) {
    return {
      type: 1 as const,
      afterResponse: {
        kind: "mark-verified" as const,
        endpointId: endpoint.id,
      },
    };
  }

  const parsed = discordCommandInteractionSchema.safeParse(value);
  if (!parsed.success) {
    throw invalidPayload();
  }
  if (
    parsed.data.application_id !== appCredential.applicationId ||
    parsed.data.data.name !== endpoint.commandName
  ) {
    throw new DiscordInteractionError(
      DISCORD_INTERACTION_ERROR_CODES.commandUnsupported,
      400,
      "The Discord slash command is not configured for this trigger.",
    );
  }

  const payload = normalizeCommand(parsed.data);
  const payloadHash = createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
  const encryptedToken = encryptToken(parsed.data.token);

  return {
    type: 5 as const,
    interactionId: payload.interactionId,
    afterResponse: {
      kind: "persist-and-dispatch" as const,
      endpointId: endpoint.id,
      credentialId: endpoint.credentialId,
      commandName: endpoint.commandName,
      payload,
      payloadHash,
      encryptedToken,
      tokenExpiresAt: getDiscordInteractionTokenExpiresAt(
        payload.interactionId,
      ),
      applicationId: appCredential.applicationId,
      publicKey: appCredential.publicKey,
    },
  };
};
