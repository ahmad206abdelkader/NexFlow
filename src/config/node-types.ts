import { DEFAULT_GEMINI_TEXT_MODEL } from "@/features/executions/ai-text-generation/schema";
import { NodeType } from "@/generated/prisma";

export const triggerNodeTypes = [
  NodeType.MANUAL_TRIGGER,
  NodeType.TELEGRAM_TRIGGER,
  NodeType.DISCORD_TRIGGER,
  NodeType.googleFormsTrigger,
] as const;

export const isTriggerNodeType = (type: NodeType | string | undefined) =>
  triggerNodeTypes.includes(type as (typeof triggerNodeTypes)[number]);

export const defaultNodeData = (type: NodeType) => {
  if (type === NodeType.googleFormsTrigger) {
    return { variableName: "googleForm" };
  }

  if (type === NodeType.AI_TEXT_GENERATION) {
    return {
      variableName: "aiText",
      model: DEFAULT_GEMINI_TEXT_MODEL,
      prompt: "",
      systemPrompt: "",
    };
  }

  if (type === NodeType.TELEGRAM_TRIGGER) {
    return {
      variableName: "telegram",
      credentialId: null,
    };
  }

  if (type === NodeType.SEND_TELEGRAM_MESSAGE) {
    return {
      variableName: "telegramMessage",
      credentialId: null,
      chatId: "{{telegram.message.chat.id}}",
      text: "{{ai.text}}",
      disableNotification: false,
    };
  }

  if (type === NodeType.DISCORD_TRIGGER) {
    return {
      variableName: "discord",
      credentialId: null,
      commandName: "ask",
      ephemeral: false,
    };
  }

  if (type === NodeType.SEND_DISCORD_REPLY) {
    return {
      variableName: "discordReply",
      text: "{{aiText.text}}",
    };
  }

  return {};
};
