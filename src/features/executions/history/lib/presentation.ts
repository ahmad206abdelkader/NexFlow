import type { NodeType, Prisma } from "@/generated/prisma";

const SENSITIVE_ASSIGNMENT =
  /\b(authorization|proxy-authorization|cookie|set-cookie|x-api-key|api[_-]?key|access[_-]?token|refresh[_-]?token|password|secret)\b(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;}\]]+)/giu;
const BEARER_TOKEN = /\bBearer\s+[A-Za-z0-9._~+/-]+=*/giu;
const SENSITIVE_QUERY_VALUE =
  /([?&](?:api[_-]?key|access[_-]?token|token|secret|password)=)[^&#\s]*/giu;

export const sanitizeExecutionError = (
  error: string | null | undefined,
): string | null => {
  const message = error?.trim();
  if (!message) {
    return null;
  }

  return message
    .replace(/\s*Response body:[\s\S]*$/iu, " Response body omitted.")
    .replace(BEARER_TOKEN, "Bearer [REDACTED]")
    .replace(SENSITIVE_ASSIGNMENT, "$1$2[REDACTED]")
    .replace(SENSITIVE_QUERY_VALUE, "$1[REDACTED]")
    .slice(0, 500);
};

const asRecord = (value: Prisma.JsonValue | null) =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? value
    : null;

const safeUsage = (value: Prisma.JsonValue | undefined) => {
  const usage = asRecord(value ?? null);
  if (!usage) {
    return undefined;
  }

  const numericUsage = Object.fromEntries(
    Object.entries(usage).filter((entry): entry is [string, number] => {
      const [key, count] = entry;
      return (
        typeof count === "number" &&
        Number.isFinite(count) &&
        /token|character|request/i.test(key)
      );
    }),
  );

  return Object.keys(numericUsage).length > 0 ? numericUsage : undefined;
};

export const createSafeNodeResultSummary = (
  nodeType: NodeType | null,
  result: Prisma.JsonValue | null,
): Record<string, Prisma.JsonValue> | null => {
  const record = asRecord(result);
  if (!record || !nodeType) {
    return null;
  }

  if (nodeType === "HTTP_REQUIST") {
    const status =
      typeof record.statusCode === "number"
        ? record.statusCode
        : typeof record.status === "number"
          ? record.status
          : undefined;
    const statusText =
      typeof record.statusText === "string"
        ? record.statusText.slice(0, 100)
        : undefined;
    const contentType =
      typeof record.contentType === "string"
        ? record.contentType.slice(0, 100)
        : undefined;

    const summary = {
      ...(status === undefined ? {} : { status }),
      ...(statusText === undefined ? {} : { statusText }),
      ...(contentType === undefined ? {} : { contentType }),
    };
    return Object.keys(summary).length > 0 ? summary : null;
  }

  if (nodeType === "AI_TEXT_GENERATION") {
    const provider =
      typeof record.provider === "string"
        ? record.provider.slice(0, 100)
        : undefined;
    const model =
      typeof record.model === "string" ? record.model.slice(0, 100) : undefined;
    const finishReason =
      typeof record.finishReason === "string"
        ? record.finishReason.slice(0, 100)
        : undefined;
    const usage = safeUsage(record.usage);

    const summary = {
      ...(provider === undefined ? {} : { provider }),
      ...(model === undefined ? {} : { model }),
      ...(finishReason === undefined ? {} : { finishReason }),
      ...(usage === undefined ? {} : { usage }),
    };
    return Object.keys(summary).length > 0 ? summary : null;
  }

  if (nodeType === "MANUAL_TRIGGER") {
    return typeof record.status === "string"
      ? { status: record.status.slice(0, 100) }
      : null;
  }

  if (nodeType === "SEND_TELEGRAM_MESSAGE") {
    const summary = {
      ...(typeof record.messageId === "number"
        ? { messageId: record.messageId }
        : {}),
      ...(typeof record.chatId === "string"
        ? { chatId: record.chatId.slice(0, 128) }
        : {}),
      ...(typeof record.date === "number" ? { date: record.date } : {}),
      ...(typeof record.chunkCount === "number"
        ? { chunkCount: record.chunkCount }
        : {}),
    };
    return Object.keys(summary).length > 0 ? summary : null;
  }

  // Webhook trigger results contain user-submitted payloads and are never
  // returned by execution-history APIs.
  return null;
};

export const formatExecutionDuration = (
  startedAt: Date | string | null,
  completedAt: Date | string | null,
) => {
  if (!startedAt) {
    return "Not started";
  }

  if (!completedAt) {
    return "In progress";
  }

  const durationMs = Math.max(
    0,
    new Date(completedAt).getTime() - new Date(startedAt).getTime(),
  );
  if (durationMs < 1000) {
    return "<1s";
  }

  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    hours > 0 ? `${hours}h` : null,
    minutes > 0 ? `${minutes}m` : null,
    seconds > 0 || (hours === 0 && minutes === 0) ? `${seconds}s` : null,
  ]
    .filter(Boolean)
    .join(" ");
};

export const shortenExecutionId = (id: string) =>
  id.length <= 12 ? id : `${id.slice(0, 8)}…${id.slice(-4)}`;

const executionTimestampFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});

export const formatExecutionTimestamp = (value: Date | string | null) =>
  value
    ? `${executionTimestampFormatter.format(new Date(value))} UTC`
    : "Not available";

export const executionNodeTypeLabel = (
  nodeType: NodeType | null | undefined,
) => {
  switch (nodeType) {
    case "MANUAL_TRIGGER":
      return "Manual Trigger";
    case "googleFormsTrigger":
      return "Google Forms Trigger";
    case "HTTP_REQUIST":
      return "HTTP Request";
    case "AI_TEXT_GENERATION":
      return "AI Text Generation";
    case "TELEGRAM_TRIGGER":
      return "Telegram Trigger";
    case "SEND_TELEGRAM_MESSAGE":
      return "Send Telegram Message";
    case "INITIAL":
      return "Initial";
    default:
      return "Unknown";
  }
};
