import type { NodeType } from "@/generated/prisma";

const nodeTypeStepNames: Record<NodeType, string> = {
  INITIAL: "initial",
  MANUAL_TRIGGER: "manual-trigger",
  HTTP_REQUIST: "http-request",
  AI_TEXT_GENERATION: "ai-text-generation",
  SEND_TELEGRAM_MESSAGE: "send-telegram-message",
  TELEGRAM_TRIGGER: "telegram-trigger",
  DISCORD_TRIGGER: "discord-trigger",
  SEND_DISCORD_REPLY: "send-discord-reply",
  googleFormsTrigger: "google-forms-trigger",
};

export const workflowStepIds = {
  initializePending: "persist:nodes:pending",
  nodeExecute: (nodeId: string, nodeType: NodeType) =>
    `execute:${nodeTypeStepNames[nodeType]}:${nodeId}`,
  nodePersist: (status: "running" | "success" | "failed", nodeId: string) =>
    `persist:${status}:${nodeId}`,
  nodePublish: (
    status: "pending" | "running" | "success" | "failed",
    nodeId: string,
  ) => `publish:${status}:${nodeId}`,
} as const;
