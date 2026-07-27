import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  generateWebhookSecret,
  hashWebhookSecret,
} from "@/features/webhooks/server/secret";
import { CredentialProvider, NodeType } from "@/generated/prisma";
import type { NormalizedTelegramMessage } from "../schema";
import {
  processTelegramWebhook,
  readLimitedTelegramBody,
  type TelegramWebhookConfigurationRecord,
  TelegramWebhookError,
  type TelegramWebhookRepository,
} from "./webhook-service";

const rawUpdate = JSON.stringify({
  update_id: 101,
  message: {
    message_id: 7,
    date: 1_750_000_000,
    text: "كيف حالك؟",
    chat: { id: 987, type: "private", username: "ahmad" },
    from: {
      id: 456,
      is_bot: false,
      first_name: "Ahmad",
      username: "ahmad",
      language_code: "ar",
    },
  },
});

const createHarness = async (
  overrides: Partial<TelegramWebhookConfigurationRecord> = {},
) => {
  const secret = generateWebhookSecret();
  const configuration: TelegramWebhookConfigurationRecord = {
    id: "webhook-db-1",
    publicId: "public-1",
    secretHash: await hashWebhookSecret(secret),
    enabled: true,
    userId: "user-1",
    workflowId: "workflow-1",
    triggerNodeId: "trigger-1",
    credentialId: "credential-1",
    credential: {
      id: "credential-1",
      userId: "user-1",
      provider: CredentialProvider.TELEGRAM_BOT,
    },
    workflow: {
      id: "workflow-1",
      userId: "user-1",
      isActive: true,
      nodes: [
        {
          id: "trigger-1",
          type: NodeType.TELEGRAM_TRIGGER,
          data: {
            variableName: "telegram",
            credentialId: "credential-1",
          },
        },
      ],
    },
    ...overrides,
  };
  const deliveries = new Map<
    string,
    {
      id: string;
      payloadHash: string;
      inngestEventId: string;
      queuedAt: Date | null;
      payload: NormalizedTelegramMessage;
    }
  >();
  let createCount = 0;
  let attemptCount = 0;
  let sendFailedCount = 0;
  let touchCount = 0;

  const repository: TelegramWebhookRepository = {
    findConfiguration: async (publicId) =>
      publicId === configuration.publicId ? configuration : null,
    findOrCreateDelivery: async (input) => {
      const existing = deliveries.get(input.updateId);
      if (existing) {
        return existing;
      }
      createCount++;
      const delivery = {
        id: `delivery-${createCount}`,
        payloadHash: input.payloadHash,
        inngestEventId: `inngest-${createCount}`,
        queuedAt: null,
        payload: input.payload,
      };
      deliveries.set(input.updateId, delivery);
      return delivery;
    },
    touchConfiguration: async () => {
      touchCount++;
    },
    markAttempt: async () => {
      attemptCount++;
    },
    markSendFailed: async () => {
      sendFailedCount++;
    },
    markQueued: async (deliveryId) => {
      const delivery = [...deliveries.values()].find(
        (candidate) => candidate.id === deliveryId,
      );
      if (delivery) {
        delivery.queuedAt = new Date();
      }
    },
  };

  return {
    secret,
    configuration,
    repository,
    deliveries,
    counts: () => ({
      createCount,
      attemptCount,
      sendFailedCount,
      touchCount,
    }),
  };
};

describe("Telegram webhook processing", () => {
  it("authenticates, normalizes, persists, and queues only durable identifiers", async () => {
    const harness = await createHarness();
    let queued:
      | {
          eventId: string;
          data: Record<string, string>;
        }
      | undefined;

    const result = await processTelegramWebhook({
      webhookId: "public-1",
      secret: harness.secret,
      rawBody: rawUpdate,
      repository: harness.repository,
      queueEvent: async (event) => {
        queued = event;
      },
    });

    assert.deepEqual(result, { accepted: true });
    assert.deepEqual(queued, {
      eventId: "inngest-1",
      data: {
        deliveryId: "delivery-1",
        workflowId: "workflow-1",
        triggerNodeId: "trigger-1",
      },
    });
    assert.equal(JSON.stringify(queued).includes("كيف حالك"), false);
    const payload = harness.deliveries.get("101")?.payload;
    assert.equal(payload?.message.text, "كيف حالك؟");
    assert.equal(payload?.message.chat.id, "987");
  });

  it("uses generic rejection for missing, invalid, and unknown secrets", async () => {
    const harness = await createHarness();
    for (const input of [
      { webhookId: "public-1", secret: null },
      { webhookId: "public-1", secret: "wrong" },
      { webhookId: "unknown", secret: "wrong" },
    ]) {
      await assert.rejects(
        processTelegramWebhook({
          ...input,
          rawBody: rawUpdate,
          repository: harness.repository,
          queueEvent: async () => undefined,
        }),
        (error) => {
          assert.ok(error instanceof TelegramWebhookError);
          assert.equal(error.status, 401);
          assert.equal(error.message, "The webhook credentials are invalid.");
          return true;
        },
      );
    }
  });

  it("rejects disabled, inactive, missing/replaced trigger, and unavailable credentials", async () => {
    const cases: Array<Partial<TelegramWebhookConfigurationRecord>> = [
      { enabled: false },
      {
        workflow: {
          id: "workflow-1",
          userId: "user-1",
          isActive: false,
          nodes: [],
        },
      },
      {
        workflow: {
          id: "workflow-1",
          userId: "user-1",
          isActive: true,
          nodes: [],
        },
      },
      {
        workflow: {
          id: "workflow-1",
          userId: "user-1",
          isActive: true,
          nodes: [
            {
              id: "trigger-1",
              type: NodeType.MANUAL_TRIGGER,
              data: {},
            },
          ],
        },
      },
      {
        credential: {
          id: "credential-1",
          userId: "other-user",
          provider: CredentialProvider.TELEGRAM_BOT,
        },
      },
    ];

    for (const overrides of cases) {
      const harness = await createHarness(overrides);
      await assert.rejects(
        processTelegramWebhook({
          webhookId: "public-1",
          secret: harness.secret,
          rawBody: rawUpdate,
          repository: harness.repository,
          queueEvent: async () => undefined,
        }),
        TelegramWebhookError,
      );
    }
  });

  it("ignores non-text and bot messages without creating deliveries", async () => {
    const harness = await createHarness();
    const nonText = JSON.stringify({
      update_id: 102,
      message: {
        message_id: 8,
        date: 1,
        chat: { id: 1, type: "private" },
        photo: [{}],
      },
    });
    const botMessage = JSON.stringify({
      ...JSON.parse(rawUpdate),
      update_id: 103,
      message: {
        ...JSON.parse(rawUpdate).message,
        from: { ...JSON.parse(rawUpdate).message.from, is_bot: true },
      },
    });

    for (const rawBody of [nonText, botMessage]) {
      assert.deepEqual(
        await processTelegramWebhook({
          webhookId: "public-1",
          secret: harness.secret,
          rawBody,
          repository: harness.repository,
          queueEvent: async () => assert.fail("must not queue"),
        }),
        { accepted: false, ignored: true },
      );
    }
    assert.equal(harness.counts().createCount, 0);
    assert.equal(harness.counts().touchCount, 2);
  });

  it("rejects malformed JSON and updates without update_id", async () => {
    const harness = await createHarness();
    for (const rawBody of ["not-json", JSON.stringify({ message: {} })]) {
      await assert.rejects(
        processTelegramWebhook({
          webhookId: "public-1",
          secret: harness.secret,
          rawBody,
          repository: harness.repository,
          queueEvent: async () => undefined,
        }),
        (error) => {
          assert.ok(error instanceof TelegramWebhookError);
          assert.equal(error.status, 400);
          return true;
        },
      );
    }
  });

  it("deduplicates update_id and queues one execution delivery", async () => {
    const harness = await createHarness();
    let queueCount = 0;
    const input = {
      webhookId: "public-1",
      secret: harness.secret,
      rawBody: rawUpdate,
      repository: harness.repository,
      queueEvent: async () => {
        queueCount++;
      },
    };

    assert.deepEqual(await processTelegramWebhook(input), { accepted: true });
    assert.deepEqual(await processTelegramWebhook(input), {
      accepted: false,
      duplicate: true,
    });
    assert.equal(harness.counts().createCount, 1);
    assert.equal(queueCount, 1);
  });

  it("allows a failed Inngest send to retry the same durable delivery", async () => {
    const harness = await createHarness();
    await assert.rejects(
      processTelegramWebhook({
        webhookId: "public-1",
        secret: harness.secret,
        rawBody: rawUpdate,
        repository: harness.repository,
        queueEvent: async () => {
          throw new Error("send failed");
        },
      }),
      TelegramWebhookError,
    );

    await processTelegramWebhook({
      webhookId: "public-1",
      secret: harness.secret,
      rawBody: rawUpdate,
      repository: harness.repository,
      queueEvent: async () => undefined,
    });
    assert.equal(harness.counts().createCount, 1);
    assert.equal(harness.counts().attemptCount, 2);
    assert.equal(harness.counts().sendFailedCount, 1);
  });

  it("rejects oversized bodies", async () => {
    const request = new Request("http://localhost", {
      method: "POST",
      headers: { "content-length": "1000" },
      body: "{}",
    });
    await assert.rejects(readLimitedTelegramBody(request, 10), (error) => {
      assert.ok(error instanceof TelegramWebhookError);
      assert.equal(error.status, 413);
      return true;
    });
  });
});
