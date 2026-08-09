import assert from "node:assert/strict";
import { generateKeyPairSync, type KeyObject, sign } from "node:crypto";
import { describe, it } from "node:test";
import { CredentialProvider, NodeType } from "@/generated/prisma";
import { serializeDiscordAppCredential } from "../schema";
import {
  DiscordInteractionError,
  type DiscordInteractionRepository,
  processDiscordInteraction,
  readDiscordInteractionBody,
  runDiscordInteractionAfterResponse,
} from "./interaction-service";

const keyPair = generateKeyPairSync("ed25519");
const publicKey = keyPair.publicKey
  .export({ format: "der", type: "spki" })
  .subarray(-32)
  .toString("hex");
const applicationId = "123456789012345678";
const plaintextCredential = serializeDiscordAppCredential({
  applicationId,
  publicKey,
});
const interactionCreatedAt = new Date("2026-08-09T12:00:00.000Z");
const interactionId = (
  (BigInt(interactionCreatedAt.getTime()) - BigInt("1420070400000")) <<
  BigInt(22)
).toString();

const signedRequest = (
  payload: unknown,
  privateKey: KeyObject = keyPair.privateKey,
) => {
  const timestamp = "1786200000";
  const rawBody = Buffer.from(JSON.stringify(payload), "utf8");
  const signature = sign(
    null,
    Buffer.concat([Buffer.from(timestamp), rawBody]),
    privateKey,
  ).toString("hex");
  return { rawBody, signature, timestamp };
};

const interaction = {
  id: interactionId,
  application_id: applicationId,
  type: 2,
  token: "server-only-interaction-token",
  channel_id: "998877665544332211",
  locale: "en-US",
  user: {
    id: "223344556677889900",
    username: "ahmad",
    global_name: "Ahmad",
  },
  data: {
    id: "334455667788990011",
    name: "ask",
    type: 1,
    options: [{ name: "message", type: 3, value: "What is Nexflow?" }],
  },
};

const createHarness = () => {
  const calls = {
    verificationLookups: 0,
    verificationRefreshes: 0,
    verified: 0,
    touched: 0,
    attempts: 0,
    failed: 0,
    queued: 0,
    deliveryInput: undefined as
      | Parameters<DiscordInteractionRepository["findOrCreateDelivery"]>[0]
      | undefined,
    event: undefined as unknown,
  };
  const endpoint = {
    id: "endpoint-db-id",
    publicId: "opaque-webhook-id",
    enabled: true,
    commandName: "ask",
    userId: "user-1",
    workflowId: "workflow-1",
    triggerNodeId: "discord-trigger",
    credentialId: "discord-credential",
    credential: {
      id: "discord-credential",
      userId: "user-1",
      provider: CredentialProvider.DISCORD_APP,
      encryptedSecret: "ciphertext",
      encryptionKeyVersion: 1,
    },
    workflow: {
      id: "workflow-1",
      userId: "user-1",
      isActive: true,
      nodes: [
        {
          id: "discord-trigger",
          type: NodeType.DISCORD_TRIGGER,
          data: {
            variableName: "discord",
            credentialId: "discord-credential",
            commandName: "ask",
            ephemeral: false,
          },
        },
      ],
    },
  };
  const repository: DiscordInteractionRepository = {
    findVerificationEndpoint: async (publicId) => {
      calls.verificationLookups += 1;
      return publicId === endpoint.publicId ? endpoint : null;
    },
    refreshVerificationEndpoint: async (publicId) => {
      calls.verificationRefreshes += 1;
      return publicId === endpoint.publicId ? endpoint : null;
    },
    findEndpoint: async (endpointId) =>
      endpointId === endpoint.id ? endpoint : null,
    findOrCreateDelivery: async (input) => {
      calls.deliveryInput = input;
      return {
        id: "delivery-1",
        payloadHash: input.payloadHash,
        inngestEventId: "inngest-event-1",
        queuedAt: null,
      };
    },
    markVerified: async () => {
      calls.verified += 1;
    },
    touchEndpoint: async () => {
      calls.touched += 1;
    },
    markAttempt: async () => {
      calls.attempts += 1;
    },
    markSendFailed: async () => {
      calls.failed += 1;
    },
    markQueued: async () => {
      calls.queued += 1;
    },
  };
  return { calls, endpoint, repository };
};

describe("Discord HTTP interactions", () => {
  it("retains the exact request bytes", async () => {
    const bytes = Buffer.from('{\n  "type": 1, "label": "مرحبا"\n}', "utf8");
    const request = new Request("http://localhost", {
      method: "POST",
      body: bytes,
      headers: { "content-length": String(bytes.byteLength) },
    });

    assert.deepEqual(
      Buffer.from(await readDiscordInteractionBody(request)),
      bytes,
    );
  });

  it("rejects an invalid Ed25519 signature with 401", async () => {
    const harness = createHarness();
    const request = signedRequest(interaction);

    await assert.rejects(
      () =>
        processDiscordInteraction({
          webhookId: harness.endpoint.publicId,
          ...request,
          signature: "00".repeat(64),
          decrypt: () => plaintextCredential,
          repository: harness.repository,
        }),
      (error: unknown) =>
        error instanceof DiscordInteractionError && error.status === 401,
    );
    assert.equal(harness.calls.deliveryInput, undefined);
    assert.equal(harness.calls.verificationRefreshes, 1);
  });

  it("answers a signed Discord PING", async () => {
    const harness = createHarness();
    const request = signedRequest({ type: 1 });
    const result = await processDiscordInteraction({
      webhookId: harness.endpoint.publicId,
      ...request,
      decrypt: () => plaintextCredential,
      repository: harness.repository,
    });

    assert.deepEqual(result, {
      type: 1,
      afterResponse: {
        kind: "mark-verified",
        endpointId: "endpoint-db-id",
      },
    });
    assert.equal(harness.calls.verified, 0);
    await runDiscordInteractionAfterResponse(result.afterResponse, {
      repository: harness.repository,
    });
    assert.equal(harness.calls.verified, 1);
    assert.equal(harness.calls.deliveryInput, undefined);
  });

  it("defers before persisting and dispatches only encrypted/token-free data", async () => {
    const harness = createHarness();
    const request = signedRequest(interaction);
    let encryptedPlaintext: string | undefined;
    const result = await processDiscordInteraction({
      webhookId: harness.endpoint.publicId,
      ...request,
      decrypt: () => plaintextCredential,
      encryptToken: (token) => {
        encryptedPlaintext = token;
        return {
          encryptedInteractionToken: "encrypted-token-envelope",
          encryptionKeyVersion: 1,
        };
      },
      repository: harness.repository,
    });

    assert.equal(result.type, 5);
    assert.equal(harness.calls.verificationLookups, 1);
    assert.equal(harness.calls.verificationRefreshes, 0);
    assert.equal(result.interactionId, interaction.id);
    assert.equal(result.afterResponse.kind, "persist-and-dispatch");
    assert.equal(result.afterResponse.endpointId, "endpoint-db-id");
    assert.equal(result.afterResponse.credentialId, "discord-credential");
    assert.equal(result.afterResponse.commandName, "ask");
    assert.equal(encryptedPlaintext, interaction.token);
    assert.equal(harness.calls.deliveryInput, undefined);
    assert.equal(harness.calls.attempts, 0);
    assert.equal(harness.calls.queued, 0);
    assert.equal(harness.calls.event, undefined);

    await runDiscordInteractionAfterResponse(result.afterResponse, {
      decryptCredential: () => plaintextCredential,
      queueEvent: async (event) => {
        harness.calls.event = event;
      },
      repository: harness.repository,
    });

    assert.equal(harness.calls.attempts, 1);
    assert.equal(harness.calls.queued, 1);
    assert.deepEqual(harness.calls.event, {
      eventId: "inngest-event-1",
      data: {
        deliveryId: "delivery-1",
        workflowId: "workflow-1",
        triggerNodeId: "discord-trigger",
      },
    });

    const deliveryInput = harness.calls.deliveryInput as unknown as Parameters<
      DiscordInteractionRepository["findOrCreateDelivery"]
    >[0];
    const serializedDelivery = JSON.stringify(deliveryInput);
    const serializedEvent = JSON.stringify(harness.calls.event);
    const serializedAction = JSON.stringify(result.afterResponse);
    assert.equal(serializedDelivery.includes(interaction.token), false);
    assert.equal(serializedEvent.includes(interaction.token), false);
    assert.equal(serializedAction.includes(interaction.token), false);
    assert.equal(
      JSON.stringify(deliveryInput.payload).includes("token"),
      false,
    );
    assert.equal(
      deliveryInput.tokenExpiresAt.toISOString(),
      "2026-08-09T12:15:00.000Z",
    );
  });

  it("records a failed post-response Inngest dispatch without delaying the acknowledgement", async () => {
    const harness = createHarness();
    const request = signedRequest(interaction);
    const result = await processDiscordInteraction({
      webhookId: harness.endpoint.publicId,
      ...request,
      decrypt: () => plaintextCredential,
      encryptToken: () => ({
        encryptedInteractionToken: "encrypted-token-envelope",
        encryptionKeyVersion: 1,
      }),
      repository: harness.repository,
    });

    assert.equal(result.type, 5);
    assert.equal(harness.calls.failed, 0);

    await assert.rejects(
      runDiscordInteractionAfterResponse(result.afterResponse, {
        decryptCredential: () => plaintextCredential,
        queueEvent: async () => {
          throw new Error("Inngest unavailable");
        },
        repository: harness.repository,
      }),
      (error: unknown) =>
        error instanceof DiscordInteractionError && error.status === 503,
    );

    assert.equal(harness.calls.attempts, 1);
    assert.equal(harness.calls.failed, 1);
    assert.equal(harness.calls.queued, 0);
  });
});
