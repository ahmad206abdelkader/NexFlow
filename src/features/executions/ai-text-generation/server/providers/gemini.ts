import { createGoogleGenerativeAI, google } from "@ai-sdk/google";
import { generateText } from "ai";
import type { AiTextGenerationProvider } from "../provider";

export const createGeminiTextGenerationProvider = (
  apiKey?: string,
): AiTextGenerationProvider => {
  const provider = apiKey ? createGoogleGenerativeAI({ apiKey }) : google;

  return async ({ model, prompt, systemPrompt }) => {
    const result = await generateText({
      model: provider(model),
      prompt,
      ...(systemPrompt ? { system: systemPrompt } : {}),
    });

    return {
      text: result.text,
      provider: "google",
      model,
      usage: {
        inputTokens: result.usage.inputTokens ?? null,
        outputTokens: result.usage.outputTokens ?? null,
        totalTokens: result.usage.totalTokens ?? null,
      },
      finishReason: result.finishReason ?? null,
    };
  };
};

export const generateTextWithGemini = createGeminiTextGenerationProvider();
