import type { NodeExecutor } from "@/features/workflow/server/executor-registry";
import { resolveWorkflowVariables } from "@/features/workflow/server/resolve-workflow-variables";
import {
  type SendTelegramMessageNodeData,
  sendTelegramMessageNodeDataSchema,
  TELEGRAM_MESSAGE_MAX_LENGTH,
} from "../schema";
import {
  createTelegramClient,
  type TelegramClient,
  TelegramClientError,
} from "./client";
import { resolveOwnedTelegramBotToken } from "./credential";

export const splitTelegramText = (
  text: string,
  maxLength = TELEGRAM_MESSAGE_MAX_LENGTH,
) => {
  const characters = [...text];
  if (characters.length <= maxLength) {
    return [text];
  }

  const chunks: string[] = [];
  let remaining = characters;
  while (remaining.length > maxLength) {
    let splitAt = maxLength;
    for (let index = maxLength; index > Math.floor(maxLength * 0.6); index--) {
      if (/\s/u.test(remaining[index - 1] ?? "")) {
        splitAt = index;
        break;
      }
    }
    chunks.push(remaining.slice(0, splitAt).join("").trimEnd());
    remaining = remaining.slice(splitAt);
    while (remaining[0] && /\s/u.test(remaining[0])) {
      remaining = remaining.slice(1);
    }
  }
  if (remaining.length > 0) {
    chunks.push(remaining.join(""));
  }
  return chunks;
};

type SendDependencies = {
  resolveToken: typeof resolveOwnedTelegramBotToken;
  createClient: (token: string) => Pick<TelegramClient, "sendMessage">;
};

export const executeSendTelegramMessageWithDependencies = async (
  context: Parameters<NodeExecutor>[0],
  dependencies: SendDependencies,
) => {
  const resolved = resolveWorkflowVariables(
    context.node.id,
    context.node.data,
    context.upstreamResults,
    {
      nodeName: context.node.name ?? context.node.type,
      executionId: context.executionId,
      variableDefinitions: context.variableDefinitions,
    },
  );
  const parsed = sendTelegramMessageNodeDataSchema.safeParse(resolved);
  if (!parsed.success) {
    throw new Error(
      `Send Telegram Message node ${context.node.id}: ${
        parsed.error.issues[0]?.message ?? "Settings are invalid."
      }`,
    );
  }
  if (!parsed.data.credentialId || !context.userId) {
    throw new Error(
      `Send Telegram Message node ${context.node.id}: Selected Telegram credential is unavailable.`,
    );
  }

  const chatId = parsed.data.chatId.trim();
  const text = parsed.data.text.trim();
  if (!chatId) {
    throw new Error(
      `Send Telegram Message node ${context.node.id}: Chat ID is required.`,
    );
  }
  if (!text) {
    throw new Error(
      `Send Telegram Message node ${context.node.id}: Message is required.`,
    );
  }

  let token: string | undefined;
  try {
    token = await dependencies.resolveToken({
      credentialId: parsed.data.credentialId,
      userId: context.userId,
    });
    const client = dependencies.createClient(token);
    const chunks = splitTelegramText(text);
    let lastMessage:
      | Awaited<ReturnType<TelegramClient["sendMessage"]>>
      | undefined;

    for (const chunk of chunks) {
      lastMessage = await client.sendMessage({
        chatId,
        text: chunk,
        disableNotification: parsed.data.disableNotification,
      });
    }

    if (!lastMessage) {
      throw new Error("No Telegram message was sent.");
    }

    return {
      messageId: lastMessage.messageId,
      chatId: lastMessage.chatId,
      date: lastMessage.date,
      text,
      chunkCount: chunks.length,
    };
  } catch (error) {
    if (error instanceof TelegramClientError) {
      throw new Error(
        `Send Telegram Message node ${context.node.id}: ${error.message}`,
      );
    }
    throw new Error(
      `Send Telegram Message node ${context.node.id}: Telegram message could not be sent.`,
    );
  } finally {
    token = undefined;
  }
};

export const executeSendTelegramMessage: NodeExecutor = (context) =>
  executeSendTelegramMessageWithDependencies(context, {
    resolveToken: resolveOwnedTelegramBotToken,
    createClient: createTelegramClient,
  });

export type { SendTelegramMessageNodeData };
