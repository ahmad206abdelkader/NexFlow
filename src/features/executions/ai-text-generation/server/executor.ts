import { CredentialEncryptionConfigurationError } from "@/features/credentials/server/encryption";
import type { NodeExecutor } from "@/features/workflow/server/executor-registry";
import { resolveWorkflowVariables } from "@/features/workflow/server/resolve-workflow-variables";
import { aiTextGenerationNodeDataSchema } from "../schema";
import { resolveOwnedGeminiApiKey } from "./credential";
import type {
  AiTextGenerationOutput,
  AiTextGenerationProvider,
} from "./provider";
import { createGeminiTextGenerationProvider } from "./providers/gemini";

export const AI_TEXT_GENERATION_PROVIDER = "google" as const;

const getSafeGeminiFailureMessage = (error: unknown) => {
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (
    message.includes("quota") ||
    message.includes("rate limit") ||
    message.includes("resource_exhausted")
  ) {
    return "Gemini quota exceeded. Retry later or check the API key's plan and billing.";
  }

  if (
    message.includes("api key not valid") ||
    message.includes("invalid api key") ||
    message.includes("api_key_invalid")
  ) {
    return "Gemini rejected the selected API key.";
  }

  if (
    message.includes("no longer available") ||
    (message.includes("model") && message.includes("not found"))
  ) {
    return "The selected Gemini model is unavailable. Choose a current model.";
  }

  return "Could not generate a response.";
};

export const executeAiTextGenerationWithProvider = async (
  context: Parameters<NodeExecutor>[0],
  provider: AiTextGenerationProvider,
): Promise<AiTextGenerationOutput> => {
  const resolvedData = resolveWorkflowVariables(
    context.node.id,
    context.node.data,
    context.upstreamResults,
    {
      nodeName: context.node.name ?? context.node.type,
      executionId: context.executionId,
      variableDefinitions: context.variableDefinitions,
    },
  );
  const parsed = aiTextGenerationNodeDataSchema.safeParse(resolvedData);

  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ??
      "AI Text Generation settings are invalid.";
    throw new Error(`AI Text Generation node ${context.node.id}: ${message}`);
  }

  try {
    return await provider({
      model: parsed.data.model,
      prompt: parsed.data.prompt,
      ...(parsed.data.systemPrompt
        ? { systemPrompt: parsed.data.systemPrompt }
        : {}),
    });
  } catch (error) {
    throw new Error(
      `AI Text Generation node ${context.node.id}: ${getSafeGeminiFailureMessage(error)}`,
    );
  }
};

export const executeAiTextGenerationWithDependencies = async (
  context: Parameters<NodeExecutor>[0],
  dependencies: {
    resolveApiKey: typeof resolveOwnedGeminiApiKey;
    createProvider: (apiKey?: string) => AiTextGenerationProvider;
  },
) => {
  const resolvedData = resolveWorkflowVariables(
    context.node.id,
    context.node.data,
    context.upstreamResults,
    {
      nodeName: context.node.name ?? context.node.type,
      executionId: context.executionId,
      variableDefinitions: context.variableDefinitions,
    },
  );
  const parsed = aiTextGenerationNodeDataSchema.safeParse(resolvedData);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ??
      "AI Text Generation settings are invalid.";
    throw new Error(`AI Text Generation node ${context.node.id}: ${message}`);
  }

  let apiKey: string | undefined;
  if (parsed.data.credentialId) {
    if (!context.userId) {
      throw new Error(
        `AI Text Generation node ${context.node.id}: Selected Gemini credential is unavailable.`,
      );
    }
    try {
      apiKey = await dependencies.resolveApiKey({
        credentialId: parsed.data.credentialId,
        userId: context.userId,
      });
    } catch (error) {
      if (error instanceof CredentialEncryptionConfigurationError) {
        throw new Error(
          `AI Text Generation node ${context.node.id}: Credential encryption is not configured.`,
        );
      }
      throw new Error(
        `AI Text Generation node ${context.node.id}: Selected Gemini credential is unavailable.`,
      );
    }
  }

  let provider: AiTextGenerationProvider | undefined =
    dependencies.createProvider(apiKey);
  try {
    return await executeAiTextGenerationWithProvider(context, provider);
  } finally {
    apiKey = undefined;
    provider = undefined;
  }
};

export const executeAiTextGeneration: NodeExecutor = async (context) => {
  const result = await executeAiTextGenerationWithDependencies(context, {
    resolveApiKey: resolveOwnedGeminiApiKey,
    createProvider: createGeminiTextGenerationProvider,
  });

  return {
    text: result.text,
    provider: result.provider,
    model: result.model,
    usage: result.usage,
    finishReason: result.finishReason,
  };
};
