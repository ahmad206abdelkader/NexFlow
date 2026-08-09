import type { NodeTypes } from "@xyflow/react";
import { InitialNode } from "@/components/initial-node";
import { SendDiscordReplyNode } from "@/features/discord/components/reply-node";
import { DiscordTriggerNode } from "@/features/discord/components/trigger-node";
import { AiTextGenerationNode } from "@/features/executions/components/ai-text-generation/node";
import { HttpRequestNode } from "@/features/executions/components/http-request/node";
import { SendTelegramMessageNode } from "@/features/telegram/components/send-message-node";
import { TelegramTriggerNode } from "@/features/telegram/components/trigger-node";
import { GoogleFormsTriggerNode } from "@/features/triggers/components/google-forms/node";
import { ManualTriggerNode } from "@/features/triggers/components/manual-trigger/node";
import { NodeType } from "@/generated/prisma";

export const nodeComponents = {
  [NodeType.INITIAL]: InitialNode,
  [NodeType.AI_TEXT_GENERATION]: AiTextGenerationNode,
  [NodeType.HTTP_REQUIST]: HttpRequestNode,
  [NodeType.SEND_TELEGRAM_MESSAGE]: SendTelegramMessageNode,
  [NodeType.TELEGRAM_TRIGGER]: TelegramTriggerNode,
  [NodeType.DISCORD_TRIGGER]: DiscordTriggerNode,
  [NodeType.SEND_DISCORD_REPLY]: SendDiscordReplyNode,
  [NodeType.MANUAL_TRIGGER]: ManualTriggerNode,
  [NodeType.googleFormsTrigger]: GoogleFormsTriggerNode,
} as const satisfies NodeTypes;

export type RegisteredNodeType = keyof typeof nodeComponents;
