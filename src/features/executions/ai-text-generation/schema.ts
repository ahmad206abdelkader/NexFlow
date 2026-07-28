import { z } from "zod";

export const GEMINI_TEXT_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.5-flash",
] as const;

export type GeminiTextModel = (typeof GEMINI_TEXT_MODELS)[number];

export const DEFAULT_GEMINI_TEXT_MODEL = GEMINI_TEXT_MODELS[0];

export const GEMINI_TEXT_MODEL_LABELS: Record<GeminiTextModel, string> = {
  "gemini-3.5-flash-lite": "Gemini 3.5 Flash-Lite",
  "gemini-3.6-flash": "Gemini 3.6 Flash",
  "gemini-3.5-flash": "Gemini 3.5 Flash",
};

export const aiTextGenerationNodeDataSchema = z.object({
  credentialId: z.string().min(1).optional(),
  variableName: z
    .string()
    .trim()
    .min(1, "Variable Name is required.")
    .regex(
      /^[A-Za-z_][A-Za-z0-9_]*$/,
      "Variable Name must start with a letter or underscore and contain only letters, numbers, and underscores.",
    ),
  model: z.enum(GEMINI_TEXT_MODELS),
  prompt: z.string().trim().min(1, "Prompt is required."),
  systemPrompt: z.string().trim().optional(),
});

export type AiTextGenerationNodeData = z.infer<
  typeof aiTextGenerationNodeDataSchema
>;
