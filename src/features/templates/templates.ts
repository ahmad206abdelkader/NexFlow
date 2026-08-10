import { DEFAULT_GEMINI_TEXT_MODEL } from "@/features/executions/ai-text-generation/schema";
import { NodeType } from "@/generated/prisma";
import type { WorkflowTemplate } from "./types";

const AI_SYSTEM_PROMPT = "";

export const workflowTemplates = [
  {
    id: "discord-ai-assistant",
    name: "Discord AI Assistant",
    description: "Build an AI-powered Discord /ask workflow using Gemini.",
    category: "AI Assistants",
    difficulty: "Beginner",
    integrations: ["discord", "gemini"],
    nodes: [
      {
        key: "discord-trigger",
        name: "Discord Trigger",
        type: NodeType.DISCORD_TRIGGER,
        position: { x: 0, y: 0 },
        data: {
          variableName: "discord",
          credentialId: null,
          commandName: "ask",
          ephemeral: false,
        },
      },
      {
        key: "ai-text",
        name: "AI Text Generation",
        type: NodeType.AI_TEXT_GENERATION,
        position: { x: 360, y: 0 },
        data: {
          variableName: "aiText",
          model: DEFAULT_GEMINI_TEXT_MODEL,
          prompt: "{{discord.command.options.message}}",
          systemPrompt: AI_SYSTEM_PROMPT,
        },
      },
      {
        key: "discord-reply",
        name: "Send Discord Reply",
        type: NodeType.SEND_DISCORD_REPLY,
        position: { x: 720, y: 0 },
        data: {
          variableName: "discordReply",
          text: "{{aiText.text}}",
        },
      },
    ],
    edges: [
      { source: "discord-trigger", target: "ai-text" },
      { source: "ai-text", target: "discord-reply" },
    ],
    metadata: {
      summary: "Discord → Gemini → Discord Reply",
    },
  },
  {
    id: "telegram-ai-assistant",
    name: "Telegram AI Assistant",
    description: "Create an AI-powered Telegram assistant using Gemini.",
    category: "AI Assistants",
    difficulty: "Beginner",
    integrations: ["telegram", "gemini"],
    nodes: [
      {
        key: "telegram-trigger",
        name: "Telegram Trigger",
        type: NodeType.TELEGRAM_TRIGGER,
        position: { x: 0, y: 0 },
        data: {
          variableName: "telegram",
          credentialId: null,
        },
      },
      {
        key: "ai-text",
        name: "AI Text Generation",
        type: NodeType.AI_TEXT_GENERATION,
        position: { x: 360, y: 0 },
        data: {
          variableName: "aiText",
          model: DEFAULT_GEMINI_TEXT_MODEL,
          prompt: "{{telegram.message.text}}",
          systemPrompt: AI_SYSTEM_PROMPT,
        },
      },
      {
        key: "telegram-message",
        name: "Send Telegram Message",
        type: NodeType.SEND_TELEGRAM_MESSAGE,
        position: { x: 720, y: 0 },
        data: {
          variableName: "telegramMessage",
          credentialId: null,
          chatId: "{{telegram.message.chat.id}}",
          text: "{{aiText.text}}",
          disableNotification: false,
        },
      },
    ],
    edges: [
      { source: "telegram-trigger", target: "ai-text" },
      { source: "ai-text", target: "telegram-message" },
    ],
    metadata: {
      summary: "Telegram → Gemini → Telegram Message",
    },
  },
  {
    id: "google-forms-ai-processor",
    name: "Google Forms AI Processor",
    description: "Process Google Forms submissions using Gemini AI.",
    category: "Form Automation",
    difficulty: "Beginner",
    integrations: ["google-forms", "gemini"],
    nodes: [
      {
        key: "google-forms-trigger",
        name: "Google Forms Trigger",
        type: NodeType.googleFormsTrigger,
        position: { x: 0, y: 0 },
        data: {
          variableName: "googleForm",
        },
      },
      {
        key: "ai-text",
        name: "AI Text Generation",
        type: NodeType.AI_TEXT_GENERATION,
        position: { x: 360, y: 0 },
        data: {
          variableName: "aiText",
          model: DEFAULT_GEMINI_TEXT_MODEL,
          prompt:
            "Process this Google Forms submission:\n{{googleForm.data.response.answers}}",
          systemPrompt: AI_SYSTEM_PROMPT,
        },
      },
    ],
    edges: [{ source: "google-forms-trigger", target: "ai-text" }],
    metadata: {
      summary: "Google Forms → Gemini",
    },
  },
] as const satisfies readonly WorkflowTemplate[];

export type WorkflowTemplateId = (typeof workflowTemplates)[number]["id"];

export const getWorkflowTemplate = (id: string) =>
  workflowTemplates.find((template) => template.id === id);
