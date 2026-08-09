import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NodeType } from "@/generated/prisma";
import { defaultNodeData, isTriggerNodeType } from "./node-types";

describe("node type registration", () => {
  it("registers the node and creates its default variable name", () => {
    assert.equal(NodeType.googleFormsTrigger, "googleFormsTrigger");
    assert.deepEqual(defaultNodeData(NodeType.googleFormsTrigger), {
      variableName: "googleForm",
    });
  });

  it("treats manual, Google Forms, Telegram, and Discord nodes as one trigger family", () => {
    assert.equal(isTriggerNodeType(NodeType.MANUAL_TRIGGER), true);
    assert.equal(isTriggerNodeType(NodeType.googleFormsTrigger), true);
    assert.equal(isTriggerNodeType(NodeType.TELEGRAM_TRIGGER), true);
    assert.equal(isTriggerNodeType(NodeType.DISCORD_TRIGGER), true);
    assert.equal(isTriggerNodeType(NodeType.HTTP_REQUIST), false);
  });

  it("registers Discord trigger and reply defaults without secrets", () => {
    assert.deepEqual(defaultNodeData(NodeType.DISCORD_TRIGGER), {
      variableName: "discord",
      credentialId: null,
      commandName: "ask",
      ephemeral: false,
    });
    assert.deepEqual(defaultNodeData(NodeType.SEND_DISCORD_REPLY), {
      variableName: "discordReply",
      text: "{{aiText.text}}",
    });
    assert.equal(
      JSON.stringify([
        defaultNodeData(NodeType.DISCORD_TRIGGER),
        defaultNodeData(NodeType.SEND_DISCORD_REPLY),
      ])
        .toLowerCase()
        .includes("token"),
      false,
    );
  });

  it("registers Telegram trigger and send-message defaults without secrets", () => {
    assert.deepEqual(defaultNodeData(NodeType.TELEGRAM_TRIGGER), {
      variableName: "telegram",
      credentialId: null,
    });
    assert.deepEqual(defaultNodeData(NodeType.SEND_TELEGRAM_MESSAGE), {
      variableName: "telegramMessage",
      credentialId: null,
      chatId: "{{telegram.message.chat.id}}",
      text: "{{ai.text}}",
      disableNotification: false,
    });
    assert.equal(
      JSON.stringify([
        defaultNodeData(NodeType.TELEGRAM_TRIGGER),
        defaultNodeData(NodeType.SEND_TELEGRAM_MESSAGE),
      ])
        .toLowerCase()
        .includes("token"),
      false,
    );
  });

  it("registers the generic AI node with Gemini-backed defaults", () => {
    assert.equal(NodeType.AI_TEXT_GENERATION, "AI_TEXT_GENERATION");
    assert.deepEqual(defaultNodeData(NodeType.AI_TEXT_GENERATION), {
      variableName: "aiText",
      model: "gemini-3.5-flash-lite",
      prompt: "",
      systemPrompt: "",
    });
    assert.equal(isTriggerNodeType(NodeType.AI_TEXT_GENERATION), false);
  });
});
