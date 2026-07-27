import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createTelegramClient,
  TELEGRAM_CLIENT_ERROR_CODES,
  TelegramClientError,
} from "./client";

const jsonResponse = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("Telegram Bot API client", () => {
  it("normalizes getMe without exposing the token", async () => {
    const client = createTelegramClient("123:private-token", {
      fetch: async () =>
        jsonResponse({
          ok: true,
          result: {
            id: 123,
            is_bot: true,
            first_name: "Nexflow",
            username: "nexflow_bot",
          },
        }),
    });

    assert.deepEqual(await client.getMe(), {
      id: "123",
      firstName: "Nexflow",
      username: "nexflow_bot",
    });
  });

  it("sends the expected setWebhook request", async () => {
    let requestBody: unknown;
    const client = createTelegramClient("token", {
      fetch: async (_url, init) => {
        requestBody = JSON.parse(String(init?.body));
        return jsonResponse({ ok: true, result: true });
      },
    });

    await client.setWebhook({
      url: "https://example.com/api/webhooks/telegram/public",
      secretToken: "webhook-secret",
      allowedUpdates: ["message"],
    });

    assert.deepEqual(requestBody, {
      url: "https://example.com/api/webhooks/telegram/public",
      secret_token: "webhook-secret",
      allowed_updates: ["message"],
    });
  });

  it("normalizes webhook info and sanitizes its last error", async () => {
    const client = createTelegramClient("private-token", {
      fetch: async () =>
        jsonResponse({
          ok: true,
          result: {
            url: "https://example.com/hook",
            pending_update_count: 2,
            last_error_message:
              "Failed URL https://example.com/private?token=private-token",
          },
        }),
    });

    const info = await client.getWebhookInfo();
    assert.equal(info.pendingUpdateCount, 2);
    assert.equal(info.lastErrorMessage?.includes("private-token"), false);
    assert.equal(info.lastErrorMessage?.includes("https://"), false);
  });

  it("deletes a webhook and sends a plain-text message", async () => {
    const bodies: unknown[] = [];
    const client = createTelegramClient("token", {
      fetch: async (url, init) => {
        bodies.push(JSON.parse(String(init?.body)));
        return String(url).endsWith("/deleteWebhook")
          ? jsonResponse({ ok: true, result: true })
          : jsonResponse({
              ok: true,
              result: {
                message_id: 45,
                date: 1234,
                text: "مرحبا",
                chat: { id: -1001 },
              },
            });
      },
    });

    assert.deepEqual(await client.deleteWebhook(), { deleted: true });
    assert.deepEqual(
      await client.sendMessage({
        chatId: "-1001",
        text: "مرحبا",
        disableNotification: false,
      }),
      {
        messageId: 45,
        chatId: "-1001",
        date: 1234,
        text: "مرحبا",
      },
    );
    assert.deepEqual(bodies[1], {
      chat_id: "-1001",
      text: "مرحبا",
      disable_notification: false,
    });
  });

  it("times out safely", async () => {
    const client = createTelegramClient("private-token", {
      timeoutMs: 1,
      fetch: async (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const error = new Error("aborted");
            error.name = "AbortError";
            reject(error);
          });
        }),
    });

    await assert.rejects(client.getMe(), (error) => {
      assert.ok(error instanceof TelegramClientError);
      assert.equal(error.code, TELEGRAM_CLIENT_ERROR_CODES.timeout);
      assert.equal(error.message.includes("private-token"), false);
      return true;
    });
  });

  it("sanitizes Telegram API failures and never exposes the Bot Token", async () => {
    const token = "123:private-token";
    const client = createTelegramClient(token, {
      fetch: async () =>
        jsonResponse(
          {
            ok: false,
            error_code: 400,
            description: `Bad token=${token} at https://api.telegram.org/bot${token}`,
          },
          400,
        ),
    });

    await assert.rejects(client.getMe(), (error) => {
      assert.ok(error instanceof TelegramClientError);
      assert.equal(error.code, TELEGRAM_CLIENT_ERROR_CODES.rejected);
      assert.equal(error.message.includes(token), false);
      assert.equal(error.message.includes("api.telegram.org"), false);
      return true;
    });
  });
});
