import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import type { NodeExecutorContext } from "@/features/workflow/server/executor-registry";
import { CredentialProvider, NodeType } from "@/generated/prisma";
import { serializeDiscordAppCredential } from "../schema";
import {
  DISCORD_REPLY_ERROR_CODES,
  DISCORD_REPLY_MAX_LENGTH,
  type DiscordReplyDependencies,
  type DiscordReplyExecutionRecord,
  type DiscordReplyRepository,
  executeSendDiscordReplyWithDependencies,
} from "./reply-executor";

const applicationId = "123456789012345678";
const interactionToken = "server-only-interaction-token";
const now = new Date("2026-08-09T12:00:00.000Z");
const respondedAt = new Date("2026-08-09T12:00:01.000Z");

const executionRecord = (): DiscordReplyExecutionRecord => ({
  workflowId: "workflow-1",
  delivery: {
    id: "delivery-1",
    payload: {
      interactionId: "112233445566778899",
      applicationId,
      command: {
        id: "334455667788990011",
        name: "ask",
        type: "CHAT_INPUT",
        options: { message: "What is NexFlow?" },
      },
      context: {
        guildId: null,
        channelId: "998877665544332211",
        locale: "en-US",
        guildLocale: null,
      },
      user: {
        id: "223344556677889900",
        username: "ahmad",
        globalName: "Ahmad",
      },
    },
    encryptedInteractionToken: "encrypted-token-envelope",
    encryptionKeyVersion: 1,
    tokenExpiresAt: new Date("2026-08-09T12:15:00.000Z"),
    endpoint: {
      userId: "user-1",
      workflowId: "workflow-1",
      credentialId: "credential-1",
      credential: {
        id: "credential-1",
        userId: "user-1",
        provider: CredentialProvider.DISCORD_APP,
        encryptedSecret: "encrypted-app-credential",
        encryptionKeyVersion: 1,
      },
    },
  },
});

const context = (
  text = "{{aiText.text}}",
  upstreamResults: NodeExecutorContext["upstreamResults"] = [
    {
      nodeId: "ai-1",
      variableName: "aiText",
      result: { text: "The resolved Discord reply." },
    },
  ],
): NodeExecutorContext => ({
  node: {
    id: "discord-reply-1",
    name: "Send Discord Reply",
    type: NodeType.SEND_DISCORD_REPLY,
    data: { variableName: "discordReply", text },
  },
  executionId: "execution-1",
  userId: "user-1",
  upstreamResults,
  variableDefinitions: upstreamResults.map((source) => ({
    nodeId: source.nodeId,
    variableName: source.variableName,
  })),
});

const createHarness = (
  record: DiscordReplyExecutionRecord = executionRecord(),
) => {
  const calls = {
    attempts: [] as Array<{ deliveryId: string; attemptedAt: Date }>,
    responded: [] as Array<
      Parameters<DiscordReplyRepository["markResponded"]>[0]
    >,
    failed: [] as Array<Parameters<DiscordReplyRepository["markFailed"]>[0]>,
    requests: [] as Array<{ url: string; init?: RequestInit }>,
    decryptedToken: 0,
    decryptedCredential: 0,
  };
  const repository: DiscordReplyRepository = {
    findExecution: async (input) => {
      assert.deepEqual(input, {
        executionId: "execution-1",
        userId: "user-1",
      });
      return record;
    },
    markAttempt: async (deliveryId, attemptedAt) => {
      calls.attempts.push({ deliveryId, attemptedAt });
    },
    markResponded: async (input) => {
      calls.responded.push(input);
    },
    markFailed: async (input) => {
      calls.failed.push(input);
    },
  };
  let clockCalls = 0;
  const dependencies: DiscordReplyDependencies = {
    repository,
    decryptToken: (encrypted) => {
      calls.decryptedToken += 1;
      assert.deepEqual(encrypted, {
        encryptedInteractionToken: "encrypted-token-envelope",
        encryptionKeyVersion: 1,
      });
      return interactionToken;
    },
    decryptCredential: (encrypted) => {
      calls.decryptedCredential += 1;
      assert.deepEqual(encrypted, {
        encryptedSecret: "encrypted-app-credential",
        encryptionKeyVersion: 1,
      });
      return serializeDiscordAppCredential({
        applicationId,
        publicKey: "ab".repeat(32),
      });
    },
    fetch: async (url, init) => {
      calls.requests.push({ url: String(url), init });
      return new Response(
        JSON.stringify({
          id: "445566778899001122",
          content: "The resolved Discord reply.",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    },
    now: () => (clockCalls++ === 0 ? now : respondedAt),
  };
  return { calls, dependencies };
};

describe("Send Discord Reply executor", () => {
  it("resolves the template and edits the deferred original response", async () => {
    const harness = createHarness();
    const result = await executeSendDiscordReplyWithDependencies(
      context(),
      harness.dependencies,
    );

    assert.equal(harness.calls.requests.length, 1);
    assert.deepEqual(harness.calls.requests[0], {
      url: `https://discord.com/api/v10/webhooks/${applicationId}/${interactionToken}/messages/@original`,
      init: {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          content: "The resolved Discord reply.",
          allowed_mentions: { parse: [] },
        }),
      },
    });
    assert.deepEqual(harness.calls.attempts, [
      { deliveryId: "delivery-1", attemptedAt: now },
    ]);
    assert.deepEqual(harness.calls.responded, [
      {
        deliveryId: "delivery-1",
        respondedAt,
        responseMessageId: "445566778899001122",
        responseContentHash: createHash("sha256")
          .update("The resolved Discord reply.")
          .digest("hex"),
      },
    ]);
    assert.deepEqual(harness.calls.failed, []);
    assert.deepEqual(result, {
      status: "responded",
      messageId: "445566778899001122",
      text: "The resolved Discord reply.",
      respondedAt: respondedAt.toISOString(),
    });
    assert.equal(JSON.stringify(result).includes(interactionToken), false);
  });

  it("rejects an expired token before decrypting it or making a request", async () => {
    const record = executionRecord();
    assert.ok(record.delivery);
    record.delivery.tokenExpiresAt = new Date(now.getTime());
    const harness = createHarness(record);

    await assert.rejects(
      executeSendDiscordReplyWithDependencies(context(), harness.dependencies),
      /Discord interaction token has expired/,
    );

    assert.equal(harness.calls.decryptedToken, 0);
    assert.equal(harness.calls.decryptedCredential, 0);
    assert.equal(harness.calls.requests.length, 0);
    assert.equal(
      harness.calls.failed[0]?.errorCode,
      DISCORD_REPLY_ERROR_CODES.tokenExpired,
    );
  });

  it("rejects replies over Discord's message limit before decrypting secrets", async () => {
    const harness = createHarness();

    await assert.rejects(
      executeSendDiscordReplyWithDependencies(
        context("x".repeat(DISCORD_REPLY_MAX_LENGTH + 1), []),
        harness.dependencies,
      ),
      /2,000 characters or fewer/,
    );

    assert.equal(harness.calls.decryptedToken, 0);
    assert.equal(harness.calls.decryptedCredential, 0);
    assert.equal(harness.calls.requests.length, 0);
    assert.equal(
      harness.calls.failed[0]?.errorCode,
      DISCORD_REPLY_ERROR_CODES.replyTooLong,
    );
  });

  it("reports only Discord's bounded numeric error code and message", async () => {
    const harness = createHarness();
    harness.dependencies.fetch = async (url, init) => {
      harness.calls.requests.push({ url: String(url), init });
      return new Response(
        JSON.stringify({
          code: 10015,
          message: "Unknown Webhook",
          errors: { interaction_token: interactionToken },
        }),
        { status: 401, headers: { "content-type": "application/json" } },
      );
    };

    await assert.rejects(
      executeSendDiscordReplyWithDependencies(context(), harness.dependencies),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message.includes(interactionToken), false);
        assert.equal(error.message.includes("interaction_token"), false);
        assert.match(
          error.message,
          /HTTP 401, Discord code 10015: Unknown Webhook/,
        );
        return true;
      },
    );
    assert.equal(
      harness.calls.failed[0]?.errorCode,
      DISCORD_REPLY_ERROR_CODES.requestRejected,
    );
    assert.equal(
      JSON.stringify(harness.calls.failed).includes(interactionToken),
      false,
    );
  });

  it("redacts a Discord error message if it contains the interaction token or request URL", async () => {
    const harness = createHarness();
    harness.dependencies.fetch = async () =>
      new Response(
        JSON.stringify({
          code: 10015,
          message: `Unknown webhook https://discord.com/api/v10/webhooks/${applicationId}/${interactionToken}`,
        }),
        { status: 404, headers: { "content-type": "application/json" } },
      );

    await assert.rejects(
      executeSendDiscordReplyWithDependencies(context(), harness.dependencies),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message.includes(interactionToken), false);
        assert.equal(error.message.includes("https://"), false);
        assert.match(error.message, /HTTP 404, Discord code 10015/);
        return true;
      },
    );
  });

  it("keeps retries idempotent by PATCHing @original each time", async () => {
    const harness = createHarness();

    await executeSendDiscordReplyWithDependencies(
      context(),
      harness.dependencies,
    );
    await executeSendDiscordReplyWithDependencies(
      context(),
      harness.dependencies,
    );

    assert.equal(harness.calls.requests.length, 2);
    assert.ok(
      harness.calls.requests.every(
        ({ url, init }) =>
          init?.method === "PATCH" && url.endsWith("/messages/@original"),
      ),
    );
  });
});
