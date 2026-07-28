import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  aiTextGenerationNodeDataSchema,
  DEFAULT_GEMINI_TEXT_MODEL,
} from "./schema";

describe("AI Text Generation node data", () => {
  it("accepts a generic AI node configured with a Gemini model", () => {
    const result = aiTextGenerationNodeDataSchema.parse({
      variableName: "generatedText",
      model: DEFAULT_GEMINI_TEXT_MODEL,
      prompt: "Summarize {{source.data}}",
      systemPrompt: "Be concise.",
    });

    assert.equal(result.variableName, "generatedText");
    assert.equal(result.model, "gemini-3.5-flash-lite");
  });

  it("requires a valid output variable and non-empty prompt", () => {
    const result = aiTextGenerationNodeDataSchema.safeParse({
      variableName: "not valid",
      model: DEFAULT_GEMINI_TEXT_MODEL,
      prompt: " ",
    });

    assert.equal(result.success, false);
  });

  it("persists only the credential id and strips secret-shaped input", () => {
    const result = aiTextGenerationNodeDataSchema.parse({
      credentialId: "credential-1",
      credentialSecret: "must-not-persist",
      variableName: "generatedText",
      model: DEFAULT_GEMINI_TEXT_MODEL,
      prompt: "Generate text.",
    });

    assert.equal(result.credentialId, "credential-1");
    assert.equal("credentialSecret" in result, false);
    assert.equal(JSON.stringify(result).includes("must-not-persist"), false);
  });
});
