import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { executeAiTextGenerationWithProvider } from "@/features/executions/ai-text-generation/server/executor";
import { NodeType } from "@/generated/prisma";
import type { NormalizedTelegramMessage } from "../schema";
import { executeSendTelegramMessageWithDependencies } from "./send-message-executor";
import { executeTelegramTrigger } from "./trigger-executor";

describe("Telegram → AI → Send Telegram Message workflow", () => {
  it("passes incoming Arabic text to AI and sends its reply to the original chat exactly once", async () => {
    const incoming: NormalizedTelegramMessage = {
      updateId: "101",
      message: {
        id: 7,
        text: "كيف حالك؟",
        date: 1_750_000_000,
        chat: {
          id: "987",
          type: "private",
          title: null,
          username: "ahmad",
          firstName: "Ahmad",
          lastName: null,
        },
        from: {
          id: "456",
          isBot: false,
          firstName: "Ahmad",
          lastName: null,
          username: "ahmad",
          languageCode: "ar",
        },
      },
    };
    const definitions = [
      { nodeId: "trigger", variableName: "telegram" },
      { nodeId: "ai", variableName: "ai" },
      { nodeId: "send", variableName: "telegramMessage" },
    ];

    const triggerResult = await executeTelegramTrigger({
      node: {
        id: "trigger",
        type: NodeType.TELEGRAM_TRIGGER,
        data: { variableName: "telegram", credentialId: "credential-1" },
      },
      triggerInput: incoming,
      upstreamResults: [],
      variableDefinitions: definitions,
    });

    let aiPrompt = "";
    const aiResult = await executeAiTextGenerationWithProvider(
      {
        node: {
          id: "ai",
          type: NodeType.AI_TEXT_GENERATION,
          data: {
            variableName: "ai",
            model: "gemini-3.5-flash-lite",
            prompt:
              "Reply naturally and briefly to this Telegram message:\n\n{{telegram.message.text}}",
            systemPrompt: "",
          },
        },
        upstreamResults: [
          {
            nodeId: "trigger",
            variableName: "telegram",
            result: triggerResult,
          },
        ],
        variableDefinitions: definitions,
      },
      async (input) => {
        aiPrompt = input.prompt;
        return {
          text: "أنا بخير، شكراً لسؤالك!",
          provider: "google",
          model: input.model,
          usage: { inputTokens: 10, outputTokens: 6, totalTokens: 16 },
          finishReason: "stop",
        };
      },
    );

    let sendCount = 0;
    let sentChatId = "";
    let sentText = "";
    const sendResult = await executeSendTelegramMessageWithDependencies(
      {
        node: {
          id: "send",
          type: NodeType.SEND_TELEGRAM_MESSAGE,
          data: {
            variableName: "telegramMessage",
            credentialId: "credential-1",
            chatId: "{{telegram.message.chat.id}}",
            text: "{{ai.text}}",
            disableNotification: false,
          },
        },
        userId: "user-1",
        executionId: "execution-1",
        upstreamResults: [
          {
            nodeId: "trigger",
            variableName: "telegram",
            result: triggerResult,
          },
          { nodeId: "ai", variableName: "ai", result: aiResult },
        ],
        variableDefinitions: definitions,
      },
      {
        resolveToken: async () => "private-bot-token",
        createClient: () => ({
          sendMessage: async (input) => {
            sendCount++;
            sentChatId = input.chatId;
            sentText = input.text;
            return {
              messageId: 99,
              chatId: input.chatId,
              date: 1_750_000_001,
              text: input.text,
            };
          },
        }),
      },
    );

    assert.match(aiPrompt, /كيف حالك؟/);
    assert.equal(sentText, "أنا بخير، شكراً لسؤالك!");
    assert.equal(sentChatId, "987");
    assert.equal(sendCount, 1);
    assert.equal(
      JSON.stringify(sendResult).includes("private-bot-token"),
      false,
    );
    assert.equal(
      JSON.stringify(definitions).includes("private-bot-token"),
      false,
    );
  });
});
