import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { NodeExecutorContext } from "@/features/workflow/server/executor-registry";
import { NodeType, type Prisma } from "@/generated/prisma";
import { TELEGRAM_CLIENT_ERROR_CODES, TelegramClientError } from "./client";
import {
  executeSendTelegramMessageWithDependencies,
  splitTelegramText,
} from "./send-message-executor";

const context = (
  data: Prisma.JsonObject,
  upstreamResults: NodeExecutorContext["upstreamResults"] = [],
): NodeExecutorContext => ({
  node: {
    id: "send-1",
    name: "Send Telegram Message",
    type: NodeType.SEND_TELEGRAM_MESSAGE,
    data,
  },
  executionId: "execution-1",
  userId: "user-1",
  upstreamResults,
  variableDefinitions: upstreamResults.map((source) => ({
    nodeId: source.nodeId,
    variableName: source.variableName,
  })),
});

describe("Send Telegram Message executor", () => {
  it("resolves trigger chat ID and AI output before sending", async () => {
    const calls: unknown[] = [];
    const result = await executeSendTelegramMessageWithDependencies(
      context(
        {
          variableName: "telegramMessage",
          credentialId: "credential-1",
          chatId: "{{telegram.message.chat.id}}",
          text: "{{ai.text}}",
          disableNotification: false,
        },
        [
          {
            nodeId: "trigger",
            variableName: "telegram",
            result: { message: { chat: { id: "-1001" }, text: "مرحبا" } },
          },
          {
            nodeId: "ai",
            variableName: "ai",
            result: { text: "أنا بخير، شكراً!" },
          },
        ],
      ),
      {
        resolveToken: async (input) => {
          assert.deepEqual(input, {
            credentialId: "credential-1",
            userId: "user-1",
          });
          return "private-token";
        },
        createClient: () => ({
          sendMessage: async (input) => {
            calls.push(input);
            return {
              messageId: 99,
              chatId: input.chatId,
              date: 1234,
              text: input.text,
            };
          },
        }),
      },
    );

    assert.deepEqual(calls, [
      {
        chatId: "-1001",
        text: "أنا بخير، شكراً!",
        disableNotification: false,
      },
    ]);
    assert.deepEqual(result, {
      messageId: 99,
      chatId: "-1001",
      date: 1234,
      text: "أنا بخير، شكراً!",
      chunkCount: 1,
    });
    assert.equal(JSON.stringify(result).includes("private-token"), false);
  });

  it("rejects empty resolved Chat ID and message", async () => {
    const dependencies = {
      resolveToken: async () => "token",
      createClient: () => ({
        sendMessage: async () => assert.fail("must not send"),
      }),
    };

    await assert.rejects(
      executeSendTelegramMessageWithDependencies(
        context(
          {
            variableName: "out",
            credentialId: "credential-1",
            chatId: "{{source.chatId}}",
            text: "hello",
            disableNotification: false,
          },
          [
            {
              nodeId: "source",
              variableName: "source",
              result: { chatId: "" },
            },
          ],
        ),
        dependencies,
      ),
      /Chat ID is required/,
    );

    await assert.rejects(
      executeSendTelegramMessageWithDependencies(
        context(
          {
            variableName: "out",
            credentialId: "credential-1",
            chatId: "123",
            text: "{{source.text}}",
            disableNotification: false,
          },
          [
            {
              nodeId: "source",
              variableName: "source",
              result: { text: "" },
            },
          ],
        ),
        dependencies,
      ),
      /Message is required/,
    );
  });

  it("splits long Unicode messages into ordered chunks", async () => {
    const text = `${"أ".repeat(4090)} نهاية طويلة`;
    const sent: string[] = [];
    const result = await executeSendTelegramMessageWithDependencies(
      context({
        variableName: "out",
        credentialId: "credential-1",
        chatId: "123",
        text,
        disableNotification: true,
      }),
      {
        resolveToken: async () => "token",
        createClient: () => ({
          sendMessage: async (input) => {
            sent.push(input.text);
            return {
              messageId: sent.length,
              chatId: input.chatId,
              date: sent.length,
              text: input.text,
            };
          },
        }),
      },
    );

    assert.equal(sent.length, 2);
    assert.ok(sent.every((chunk) => [...chunk].length <= 4096));
    assert.deepEqual(sent, splitTelegramText(text));
    assert.equal(result.chunkCount, 2);
    assert.equal(result.text, text);
  });

  it("sanitizes Telegram and credential failures", async () => {
    await assert.rejects(
      executeSendTelegramMessageWithDependencies(
        context({
          variableName: "out",
          credentialId: "credential-1",
          chatId: "123",
          text: "hello",
          disableNotification: false,
        }),
        {
          resolveToken: async () => "private-token",
          createClient: () => ({
            sendMessage: async () => {
              throw new TelegramClientError(
                TELEGRAM_CLIENT_ERROR_CODES.rejected,
                "Telegram rejected the request.",
              );
            },
          }),
        },
      ),
      (error) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message.includes("private-token"), false);
        assert.match(error.message, /Telegram rejected/);
        return true;
      },
    );

    await assert.rejects(
      executeSendTelegramMessageWithDependencies(
        context({
          variableName: "out",
          credentialId: "foreign",
          chatId: "123",
          text: "hello",
          disableNotification: false,
        }),
        {
          resolveToken: async () => {
            throw new Error("cross-user token must not be revealed");
          },
          createClient: () => ({
            sendMessage: async () => assert.fail("must not send"),
          }),
        },
      ),
      (error) => {
        assert.ok(error instanceof Error);
        assert.equal(error.message.includes("cross-user"), false);
        return true;
      },
    );
  });
});
