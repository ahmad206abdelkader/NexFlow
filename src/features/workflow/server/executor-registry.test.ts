import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NodeType } from "@/generated/prisma";
import {
  ExecutorRegistry,
  workflowExecutorRegistry,
} from "./executor-registry";

describe("ExecutorRegistry", () => {
  it("registers and resolves an executor by node type", async () => {
    const registry = new ExecutorRegistry().register(
      NodeType.INITIAL,
      async ({ node }) => ({ nodeId: node.id }),
    );
    const result = await registry.resolve(NodeType.INITIAL)({
      node: { id: "initial", type: NodeType.INITIAL, data: {} },
      upstreamResults: [],
      variableDefinitions: [],
    });

    assert.deepEqual(result, { nodeId: "initial" });
  });

  it("rejects duplicate registrations", () => {
    const registry = new ExecutorRegistry().register(
      NodeType.INITIAL,
      async () => ({}),
    );

    assert.throws(
      () => registry.register(NodeType.INITIAL, async () => ({})),
      /Executor for node type INITIAL is already registered\./,
    );
  });

  it("returns a clear error when no executor is registered", () => {
    const registry = new ExecutorRegistry();

    assert.throws(
      () => registry.resolve(NodeType.INITIAL),
      /Workflow node type INITIAL has no registered executor\./,
    );
  });

  it("registers the existing trigger and HTTP Request executors", async () => {
    assert.equal(workflowExecutorRegistry.has(NodeType.MANUAL_TRIGGER), true);
    assert.equal(
      workflowExecutorRegistry.has(NodeType.googleFormsTrigger),
      true,
    );
    assert.equal(workflowExecutorRegistry.has(NodeType.HTTP_REQUIST), true);
    assert.equal(
      workflowExecutorRegistry.has(NodeType.AI_TEXT_GENERATION),
      true,
    );
    assert.equal(workflowExecutorRegistry.has(NodeType.TELEGRAM_TRIGGER), true);
    assert.equal(
      workflowExecutorRegistry.has(NodeType.SEND_TELEGRAM_MESSAGE),
      true,
    );
    assert.equal(workflowExecutorRegistry.has(NodeType.DISCORD_TRIGGER), true);
    assert.equal(
      workflowExecutorRegistry.has(NodeType.SEND_DISCORD_REPLY),
      true,
    );
    assert.equal(
      typeof workflowExecutorRegistry.resolve(NodeType.HTTP_REQUIST),
      "function",
    );
    assert.equal(
      typeof workflowExecutorRegistry.resolve(NodeType.AI_TEXT_GENERATION),
      "function",
    );

    const triggerResult = await workflowExecutorRegistry.resolve(
      NodeType.MANUAL_TRIGGER,
    )({
      node: {
        id: "trigger",
        type: NodeType.MANUAL_TRIGGER,
        data: {},
      },
      upstreamResults: [],
      variableDefinitions: [],
    });

    assert.deepEqual(triggerResult, {
      triggerNodeId: "trigger",
      status: "triggered",
    });
  });

  it("normalizes Discord Trigger input without interaction tokens", async () => {
    const triggerInput = {
      interactionId: "123",
      applicationId: "456",
      command: {
        id: "789",
        name: "ask",
        type: "CHAT_INPUT" as const,
        options: { message: "hello" },
      },
      context: {
        guildId: "100",
        channelId: "200",
        locale: "en-US",
        guildLocale: "en-US",
      },
      user: { id: "300", username: "tester", globalName: "Tester" },
    };
    const result = await workflowExecutorRegistry.resolve(
      NodeType.DISCORD_TRIGGER,
    )({
      node: {
        id: "discord-trigger",
        type: NodeType.DISCORD_TRIGGER,
        data: {
          variableName: "discord",
          credentialId: "credential-1",
          commandName: "ask",
          ephemeral: false,
        },
      },
      triggerInput,
      upstreamResults: [],
      variableDefinitions: [],
    });

    assert.deepEqual(result, triggerInput);
    assert.equal(JSON.stringify(result).toLowerCase().includes("token"), false);
  });

  it("normalizes Telegram Trigger input without credentials", async () => {
    const triggerInput = {
      updateId: "101",
      message: {
        id: 7,
        text: "كيف حالك؟",
        date: 1,
        chat: {
          id: "987",
          type: "private",
          title: null,
          username: null,
          firstName: null,
          lastName: null,
        },
        from: null,
      },
    };
    const result = await workflowExecutorRegistry.resolve(
      NodeType.TELEGRAM_TRIGGER,
    )({
      node: {
        id: "telegram-trigger",
        type: NodeType.TELEGRAM_TRIGGER,
        data: { variableName: "telegram", credentialId: "credential-1" },
      },
      triggerInput,
      upstreamResults: [],
      variableDefinitions: [],
    });

    assert.deepEqual(result, triggerInput);
    assert.equal(JSON.stringify(result).toLowerCase().includes("token"), false);
  });

  it("normalizes Google Forms trigger input under data", async () => {
    const triggerInput = {
      eventId: "response-1",
      submittedAt: "2026-07-23T12:00:00.000Z",
      form: { id: "form-1", title: "Customer Feedback" },
      response: {
        id: "response-1",
        answers: { Email: "ahmad@example.com" },
        answerList: [{ question: "Email", value: "ahmad@example.com" }],
      },
    };
    const result = await workflowExecutorRegistry.resolve(
      NodeType.googleFormsTrigger,
    )({
      node: {
        id: "google-trigger",
        type: NodeType.googleFormsTrigger,
        data: { variableName: "googleForm" },
      },
      triggerInput,
      upstreamResults: [],
      variableDefinitions: [],
    });

    assert.deepEqual(result, { data: triggerInput });
  });

  it("resolves HTTP endpoint and JSON body templates through the registered executor", async () => {
    const result = await workflowExecutorRegistry.resolve(
      NodeType.HTTP_REQUIST,
    )({
      node: {
        id: "http-node",
        name: "HTTP Request",
        type: NodeType.HTTP_REQUIST,
        data: {
          endpoint: "https://httpbingo.org/anything/{{source.data.path}}",
          method: "POST",
          body: JSON.stringify({
            id: "{{source.data.id}}",
            active: "{{source.data.active}}",
          }),
        },
      },
      executionId: "execution-1",
      upstreamResults: [
        {
          nodeId: "source-node",
          nodeName: "HTTP Request",
          variableName: "source",
          result: {
            data: { path: "templated", id: 15, active: true },
          },
        },
      ],
      variableDefinitions: [
        {
          nodeId: "source-node",
          nodeName: "HTTP Request",
          variableName: "source",
        },
      ],
    });
    const response = result.data as {
      json: unknown;
      url: string;
    };

    assert.match(response.url, /\/anything\/templated$/);
    assert.deepEqual(response.json, { id: 15, active: true });
  });
});
