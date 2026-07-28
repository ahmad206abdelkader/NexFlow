import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NodeType } from "@/generated/prisma";
import {
  AI_TEXT_GENERATION_PROVIDER,
  executeAiTextGenerationWithDependencies,
  executeAiTextGenerationWithProvider,
} from "./executor";
import type {
  AiTextGenerationProvider,
  AiTextGenerationProviderInput,
} from "./provider";

describe("AI Text Generation executor", () => {
  it("uses Gemini behind the generic node identity and preserves its output contract", async () => {
    let received: AiTextGenerationProviderInput | undefined;
    const provider: AiTextGenerationProvider = async (input) => {
      received = input;
      return {
        text: "A concise summary.",
        provider: "google",
        model: input.model,
        usage: {
          inputTokens: 12,
          outputTokens: 4,
          totalTokens: 16,
        },
        finishReason: "stop",
      };
    };

    const result = await executeAiTextGenerationWithProvider(
      {
        node: {
          id: "ai-node",
          name: "AI Text Generation",
          type: NodeType.AI_TEXT_GENERATION,
          data: {
            variableName: "generatedText",
            model: "gemini-3.5-flash-lite",
            prompt: "Summarize: {{source.text}}",
            systemPrompt: "Be concise.",
          },
        },
        executionId: "execution-1",
        upstreamResults: [
          {
            nodeId: "source-node",
            variableName: "source",
            result: { text: "A long source document." },
          },
        ],
        variableDefinitions: [
          {
            nodeId: "source-node",
            variableName: "source",
          },
        ],
      },
      provider,
    );

    assert.equal(NodeType.AI_TEXT_GENERATION, "AI_TEXT_GENERATION");
    assert.equal(AI_TEXT_GENERATION_PROVIDER, "google");
    assert.deepEqual(received, {
      model: "gemini-3.5-flash-lite",
      prompt: "Summarize: A long source document.",
      systemPrompt: "Be concise.",
    });
    assert.deepEqual(result, {
      text: "A concise summary.",
      provider: "google",
      model: "gemini-3.5-flash-lite",
      usage: {
        inputTokens: 12,
        outputTokens: 4,
        totalTokens: 16,
      },
      finishReason: "stop",
    });
  });

  it("does not expose provider errors through workflow execution", async () => {
    await assert.rejects(
      executeAiTextGenerationWithProvider(
        {
          node: {
            id: "ai-node",
            type: NodeType.AI_TEXT_GENERATION,
            data: {
              variableName: "generatedText",
              model: "gemini-3.5-flash-lite",
              prompt: "Generate text.",
            },
          },
          upstreamResults: [],
          variableDefinitions: [],
        },
        async () => {
          throw new Error("provider response containing sensitive details");
        },
      ),
      (error: unknown) =>
        error instanceof Error &&
        error.message ===
          "AI Text Generation node ai-node: Could not generate a response.",
    );
  });

  it("returns an actionable message when Gemini quota is exhausted", async () => {
    await assert.rejects(
      executeAiTextGenerationWithProvider(
        {
          node: {
            id: "ai-node",
            type: NodeType.AI_TEXT_GENERATION,
            data: {
              variableName: "generatedText",
              model: "gemini-3.5-flash-lite",
              prompt: "Generate text.",
            },
          },
          upstreamResults: [],
          variableDefinitions: [],
        },
        async () => {
          throw new Error(
            "You exceeded your current quota. API key: sensitive-value",
          );
        },
      ),
      (error: unknown) =>
        error instanceof Error &&
        !error.message.includes("sensitive-value") &&
        error.message ===
          "AI Text Generation node ai-node: Gemini quota exceeded. Retry later or check the API key's plan and billing.",
    );
  });

  it("returns an actionable message when the selected model is unavailable", async () => {
    await assert.rejects(
      executeAiTextGenerationWithProvider(
        {
          node: {
            id: "ai-node",
            type: NodeType.AI_TEXT_GENERATION,
            data: {
              variableName: "generatedText",
              model: "gemini-3.5-flash-lite",
              prompt: "Generate text.",
            },
          },
          upstreamResults: [],
          variableDefinitions: [],
        },
        async () => {
          throw new Error(
            "This model is no longer available. API key: sensitive-value",
          );
        },
      ),
      (error: unknown) =>
        error instanceof Error &&
        !error.message.includes("sensitive-value") &&
        error.message ===
          "AI Text Generation node ai-node: The selected Gemini model is unavailable. Choose a current model.",
    );
  });

  it("resolves an owned saved key while keeping it out of output", async () => {
    const secret = "owned-gemini-key";
    let providerKey: string | undefined;
    const result = await executeAiTextGenerationWithDependencies(
      {
        node: {
          id: "ai-node",
          type: NodeType.AI_TEXT_GENERATION,
          data: {
            credentialId: "credential-1",
            variableName: "generatedText",
            model: "gemini-3.5-flash-lite",
            prompt: "Generate text.",
          },
        },
        userId: "owner-1",
        upstreamResults: [],
        variableDefinitions: [],
      },
      {
        resolveApiKey: async (input) => {
          assert.deepEqual(input, {
            credentialId: "credential-1",
            userId: "owner-1",
          });
          return secret;
        },
        createProvider: (apiKey) => {
          providerKey = apiKey;
          return async (input) => ({
            text: "Safe output",
            provider: "google",
            model: input.model,
            usage: {
              inputTokens: null,
              outputTokens: null,
              totalTokens: null,
            },
            finishReason: "stop",
          });
        },
      },
    );

    assert.equal(providerKey, secret);
    assert.equal(result.text, "Safe output");
    assert.equal(JSON.stringify(result).includes(secret), false);
  });

  it("uses the environment-backed provider when credentialId is absent", async () => {
    let resolverCalled = false;
    let providerKey: string | undefined = "not-called";
    await executeAiTextGenerationWithDependencies(
      {
        node: {
          id: "ai-node",
          type: NodeType.AI_TEXT_GENERATION,
          data: {
            variableName: "generatedText",
            model: "gemini-3.5-flash-lite",
            prompt: "Generate text.",
          },
        },
        userId: "owner-1",
        upstreamResults: [],
        variableDefinitions: [],
      },
      {
        resolveApiKey: async () => {
          resolverCalled = true;
          return "unexpected";
        },
        createProvider: (apiKey) => {
          providerKey = apiKey;
          return async (input) => ({
            text: "Fallback output",
            provider: "google",
            model: input.model,
            usage: {
              inputTokens: null,
              outputTokens: null,
              totalTokens: null,
            },
            finishReason: "stop",
          });
        },
      },
    );

    assert.equal(resolverCalled, false);
    assert.equal(providerKey, undefined);
  });

  it("does not leak a saved key through provider errors", async () => {
    const secret = "never-leak-this-key";
    await assert.rejects(
      executeAiTextGenerationWithDependencies(
        {
          node: {
            id: "ai-node",
            type: NodeType.AI_TEXT_GENERATION,
            data: {
              credentialId: "credential-1",
              variableName: "generatedText",
              model: "gemini-3.5-flash-lite",
              prompt: "Generate text.",
            },
          },
          userId: "owner-1",
          upstreamResults: [],
          variableDefinitions: [],
        },
        {
          resolveApiKey: async () => secret,
          createProvider: () => async () => {
            throw new Error(`provider rejected ${secret}`);
          },
        },
      ),
      (error: unknown) =>
        error instanceof Error &&
        !error.message.includes(secret) &&
        error.message ===
          "AI Text Generation node ai-node: Could not generate a response.",
    );
  });
});
