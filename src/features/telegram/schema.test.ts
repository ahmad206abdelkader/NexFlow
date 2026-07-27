import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  normalizeTelegramTextMessage,
  sendTelegramMessageNodeDataSchema,
  telegramTriggerNodeDataSchema,
} from "./schema";

const update = {
  update_id: 900719,
  message: {
    message_id: 12,
    date: 1_750_000_000,
    text: "كيف حالك؟",
    chat: {
      id: -100123,
      type: "supergroup",
      title: "Support",
      username: "support_chat",
    },
    from: {
      id: 456,
      is_bot: false,
      first_name: "Ahmad",
      last_name: "Test",
      username: "ahmad",
      language_code: "ar",
    },
  },
};

describe("Telegram update normalization", () => {
  it("normalizes a text message and stores identifiers as strings", () => {
    assert.deepEqual(normalizeTelegramTextMessage(update), {
      updateId: "900719",
      message: {
        id: 12,
        text: "كيف حالك؟",
        date: 1_750_000_000,
        chat: {
          id: "-100123",
          type: "supergroup",
          title: "Support",
          username: "support_chat",
          firstName: null,
          lastName: null,
        },
        from: {
          id: "456",
          isBot: false,
          firstName: "Ahmad",
          lastName: "Test",
          username: "ahmad",
          languageCode: "ar",
        },
      },
    });
  });

  it("ignores non-text, unsupported, and bot messages", () => {
    assert.equal(
      normalizeTelegramTextMessage({
        update_id: 1,
        message: { ...update.message, text: undefined, photo: [{}] },
      }),
      null,
    );
    assert.equal(
      normalizeTelegramTextMessage({
        ...update,
        message: {
          ...update.message,
          from: { ...update.message.from, is_bot: true },
        },
      }),
      null,
    );
    assert.equal(
      normalizeTelegramTextMessage({ update_id: 1, callback_query: {} }),
      null,
    );
  });

  it("validates Telegram Trigger and Send Message settings", () => {
    assert.equal(
      telegramTriggerNodeDataSchema.safeParse({
        variableName: "invalid name",
        credentialId: null,
      }).success,
      false,
    );
    assert.equal(
      sendTelegramMessageNodeDataSchema.safeParse({
        variableName: "telegramMessage",
        credentialId: null,
        chatId: "{{telegram.message.chat.id}}",
        text: "{{ai.text}}",
        disableNotification: false,
      }).success,
      false,
    );
    assert.equal(
      sendTelegramMessageNodeDataSchema.safeParse({
        variableName: "telegramMessage",
        credentialId: "credential-1",
        chatId: "",
        text: "",
        disableNotification: false,
      }).success,
      false,
    );
  });
});
