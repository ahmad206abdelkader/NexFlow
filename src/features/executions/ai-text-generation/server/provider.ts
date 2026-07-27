import type { GeminiTextModel } from "../schema";

export type AiTextGenerationProviderInput = {
  model: GeminiTextModel;
  prompt: string;
  systemPrompt?: string;
};

export type AiTextGenerationOutput = {
  text: string;
  provider: "google";
  model: string;
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    totalTokens: number | null;
  };
  finishReason: string | null;
};

export type AiTextGenerationProvider = (
  input: AiTextGenerationProviderInput,
) => Promise<AiTextGenerationOutput>;
