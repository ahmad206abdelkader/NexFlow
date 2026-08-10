import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NodeType, type Prisma } from "@/generated/prisma";
import {
  normalizeWorkflowNodes,
  synchronizeWorkflowSave,
  validateWorkflowGraph,
  type WorkflowUpdateInput,
  workflowUpdateInputSchema,
} from "./workflow-save";

type StoredNode = {
  id: string;
  workflowId: string;
  name: string;
  type: NodeType;
  position: { x: number; y: number };
  data: Record<string, unknown>;
};

type StoredEdge = {
  id: string;
  workflowId: string;
  fromNodeId: string;
  toNodeId: string;
  fromOutput: string;
  toInput: string;
};

type StoredDiscordEndpoint = {
  publicId: string;
  enabled: boolean;
  commandName: string;
  userId: string;
  workflowId: string;
  triggerNodeId: string;
  credentialId: string;
};

const workflow = (id: string, userId = "user-1") => ({
  id,
  name: id,
  isActive: true,
  createdAt: new Date("2026-07-27T00:00:00.000Z"),
  updatedAt: new Date("2026-07-27T00:00:00.000Z"),
  userId,
});

const createState = () => ({
  workflows: [workflow("workflow-1"), workflow("workflow-2")],
  nodes: [] as StoredNode[],
  edges: [] as StoredEdge[],
  discordEndpoints: [] as StoredDiscordEndpoint[],
  credentialIds: new Set(["telegram-trigger", "telegram-send"]),
});

const matchesIdFilter = (
  id: string,
  filter?: { in?: string[]; notIn?: string[] },
) =>
  (!filter?.in || filter.in.includes(id)) &&
  (!filter?.notIn || !filter.notIn.includes(id));

const createTransaction = (state: ReturnType<typeof createState>) => {
  const tx = {
    workflow: {
      findUnique: async ({
        where,
      }: {
        where: { id: string; userId: string };
      }) =>
        state.workflows.find(
          (item) => item.id === where.id && item.userId === where.userId,
        ) ?? null,
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { updatedAt: Date };
      }) => {
        const item = state.workflows.find((entry) => entry.id === where.id);
        if (!item) {
          throw new Error("Workflow not found");
        }
        item.updatedAt = data.updatedAt;
        return item;
      },
    },
    node: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        state.nodes
          .filter((node) => where.id.in.includes(node.id))
          .map(({ id, workflowId }) => ({ id, workflowId })),
      deleteMany: async ({
        where,
      }: {
        where: { workflowId: string; id?: { notIn?: string[] } };
      }) => {
        const before = state.nodes.length;
        state.nodes = state.nodes.filter(
          (node) =>
            node.workflowId !== where.workflowId ||
            !matchesIdFilter(node.id, where.id),
        );
        const nodeIds = new Set(state.nodes.map((node) => node.id));
        state.edges = state.edges.filter(
          (edge) => nodeIds.has(edge.fromNodeId) && nodeIds.has(edge.toNodeId),
        );
        return { count: before - state.nodes.length };
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: Omit<StoredNode, "id" | "workflowId">;
      }) => {
        const node = state.nodes.find((entry) => entry.id === where.id);
        if (!node) {
          throw new Error("Node not found");
        }
        Object.assign(node, data);
        return node;
      },
      create: async ({ data }: { data: StoredNode }) => {
        if (state.nodes.some((node) => node.id === data.id)) {
          throw new Error("Duplicate node ID");
        }
        state.nodes.push(structuredClone(data));
        return data;
      },
    },
    connection: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) =>
        state.edges
          .filter((edge) => where.id.in.includes(edge.id))
          .map((edge) => ({ ...edge })),
      deleteMany: async ({
        where,
      }: {
        where: {
          workflowId: string;
          id?: { in?: string[]; notIn?: string[] };
        };
      }) => {
        const before = state.edges.length;
        state.edges = state.edges.filter((edge) => {
          if (edge.workflowId !== where.workflowId) {
            return true;
          }
          return !matchesIdFilter(edge.id, where.id);
        });
        return { count: before - state.edges.length };
      },
      create: async ({ data }: { data: StoredEdge }) => {
        if (state.edges.some((edge) => edge.id === data.id)) {
          throw new Error("Duplicate edge ID");
        }
        state.edges.push({ ...data });
        return data;
      },
    },
    credential: {
      count: async ({ where }: { where: { id: { in: string[] } } }) =>
        where.id.in.filter((id) => state.credentialIds.has(id)).length,
    },
    googleFormsWebhook: { updateMany: async () => ({ count: 0 }) },
    telegramWebhook: { updateMany: async () => ({ count: 0 }) },
    discordInteractionEndpoint: {
      updateMany: async () => ({ count: 0 }),
      upsert: async ({
        where,
        create,
        update,
      }: {
        where: {
          workflowId_triggerNodeId: {
            workflowId: string;
            triggerNodeId: string;
          };
        };
        create: StoredDiscordEndpoint;
        update: Partial<StoredDiscordEndpoint>;
      }) => {
        const identity = where.workflowId_triggerNodeId;
        const existing = state.discordEndpoints.find(
          (endpoint) =>
            endpoint.workflowId === identity.workflowId &&
            endpoint.triggerNodeId === identity.triggerNodeId,
        );
        if (existing) {
          Object.assign(existing, update);
          return existing;
        }
        state.discordEndpoints.push({ ...create });
        return create;
      },
    },
  };
  return tx as unknown as Prisma.TransactionClient;
};

const node = (
  id: string,
  type: NodeType,
  data: Record<string, unknown> = {},
) => ({
  id,
  type,
  position: { x: 0, y: 0 },
  data,
});

const save = async (
  state: ReturnType<typeof createState>,
  rawInput: WorkflowUpdateInput,
) => {
  const input = workflowUpdateInputSchema.parse(rawInput);
  const nodes = normalizeWorkflowNodes(input.nodes);
  validateWorkflowGraph(nodes, input.edges);
  return synchronizeWorkflowSave({
    tx: createTransaction(state),
    input,
    nodes,
    userId: "user-1",
  });
};

const manualGraph = (): WorkflowUpdateInput => ({
  id: "workflow-1",
  nodes: [
    node("manual-1", NodeType.MANUAL_TRIGGER),
    node("http-1", NodeType.HTTP_REQUIST, {
      method: "GET",
      endpoint: "https://example.com",
    }),
  ],
  edges: [
    {
      id: "edge-1",
      source: "manual-1",
      target: "http-1",
      sourceHandle: "main",
      targetHandle: "main",
    },
  ],
});

describe("workflow save validation", () => {
  it("keeps normal saves strict while allowing credential-free template drafts", () => {
    const telegramTrigger = node("trigger-1", NodeType.TELEGRAM_TRIGGER, {
      variableName: "telegram",
      credentialId: null,
    });

    assert.throws(
      () => normalizeWorkflowNodes([telegramTrigger]),
      /Telegram Trigger credential is required/,
    );
    assert.deepEqual(
      normalizeWorkflowNodes([telegramTrigger], {
        allowUnconfiguredCredentials: true,
      })[0]?.data,
      { variableName: "telegram", credentialId: null },
    );
  });

  it("rejects duplicate node IDs before database writes", () => {
    const input = manualGraph();
    input.nodes.push(node("http-1", NodeType.HTTP_REQUIST));
    assert.throws(
      () => workflowUpdateInputSchema.parse(input),
      /Node IDs must be unique/,
    );
  });

  it("rejects duplicate edge IDs before database writes", () => {
    const input = manualGraph();
    input.edges.push({
      ...input.edges[0],
      sourceHandle: "secondary",
    });
    assert.throws(
      () => workflowUpdateInputSchema.parse(input),
      /Edge IDs must be unique/,
    );
  });

  it("rejects a node ID owned by another workflow", async () => {
    const state = createState();
    state.nodes.push({
      id: "foreign-node",
      workflowId: "workflow-2",
      name: NodeType.HTTP_REQUIST,
      type: NodeType.HTTP_REQUIST,
      position: { x: 0, y: 0 },
      data: {},
    });
    const input = manualGraph();
    input.nodes[1] = node("foreign-node", NodeType.HTTP_REQUIST);
    input.edges[0].target = "foreign-node";

    await assert.rejects(
      () => save(state, input),
      /belongs to another workflow/,
    );
    assert.equal(state.nodes[0]?.workflowId, "workflow-2");
  });
});

describe("workflow graph synchronization", () => {
  it("saves a newly configured workflow and preserves its edge ID", async () => {
    const state = createState();
    state.nodes.push({
      id: "initial-1",
      workflowId: "workflow-1",
      name: NodeType.INITIAL,
      type: NodeType.INITIAL,
      position: { x: 0, y: 0 },
      data: {},
    });

    await save(state, manualGraph());

    assert.deepEqual(state.nodes.map((item) => item.id).sort(), [
      "http-1",
      "manual-1",
    ]);
    assert.equal(state.edges[0]?.id, "edge-1");
  });

  it("saves the same workflow repeatedly without duplicate writes", async () => {
    const state = createState();
    await save(state, manualGraph());
    await save(state, manualGraph());

    assert.equal(state.nodes.length, 2);
    assert.equal(state.edges.length, 1);
  });

  it("updates existing node settings and positions with a stable ID", async () => {
    const state = createState();
    await save(state, manualGraph());
    const edited = manualGraph();
    edited.nodes[1] = {
      ...edited.nodes[1],
      position: { x: 40, y: 80 },
      data: { method: "POST", endpoint: "https://example.com/save" },
    };

    await save(state, edited);

    const saved = state.nodes.find((item) => item.id === "http-1");
    assert.deepEqual(saved?.position, { x: 40, y: 80 });
    assert.deepEqual(saved?.data, {
      method: "POST",
      endpoint: "https://example.com/save",
    });
  });

  it("adds a new node and edge", async () => {
    const state = createState();
    await save(state, manualGraph());
    const extended = manualGraph();
    extended.nodes.push(node("http-2", NodeType.HTTP_REQUIST));
    extended.edges.push({
      id: "edge-2",
      source: "http-1",
      target: "http-2",
    });

    await save(state, extended);

    assert.ok(state.nodes.some((item) => item.id === "http-2"));
    assert.ok(state.edges.some((item) => item.id === "edge-2"));
  });

  it("removes an obsolete node and its edge safely", async () => {
    const state = createState();
    const extended = manualGraph();
    extended.nodes.push(node("http-2", NodeType.HTTP_REQUIST));
    extended.edges.push({
      id: "edge-2",
      source: "http-1",
      target: "http-2",
    });
    await save(state, extended);

    await save(state, manualGraph());

    assert.equal(
      state.nodes.some((item) => item.id === "http-2"),
      false,
    );
    assert.equal(
      state.edges.some((item) => item.id === "edge-2"),
      false,
    );
  });

  it("persists credentialId for Telegram Trigger and Send Message nodes", async () => {
    const state = createState();
    const input: WorkflowUpdateInput = {
      id: "workflow-1",
      nodes: [
        node("trigger-1", NodeType.TELEGRAM_TRIGGER, {
          variableName: "telegram",
          credentialId: "telegram-trigger",
        }),
        node("send-1", NodeType.SEND_TELEGRAM_MESSAGE, {
          variableName: "telegramMessage",
          credentialId: "telegram-send",
          chatId: "{{telegram.message.chat.id}}",
          text: "Hello",
          disableNotification: false,
        }),
      ],
      edges: [
        {
          id: "telegram-edge",
          source: "trigger-1",
          target: "send-1",
        },
      ],
    };

    await save(state, input);
    await save(state, input);

    assert.deepEqual(
      state.nodes.find((item) => item.id === "trigger-1")?.data,
      {
        variableName: "telegram",
        credentialId: "telegram-trigger",
      },
    );
    assert.equal(
      state.nodes.find((item) => item.id === "send-1")?.data.credentialId,
      "telegram-send",
    );
    assert.equal(
      Object.keys(
        state.nodes.find((item) => item.id === "send-1")?.data ?? {},
      ).some((key) => /token|secret/i.test(key)),
      false,
    );
  });

  it("persists token-free Discord Trigger and Reply settings", async () => {
    const state = createState();
    state.credentialIds.add("discord-app");
    const input: WorkflowUpdateInput = {
      id: "workflow-1",
      nodes: [
        node("discord-trigger", NodeType.DISCORD_TRIGGER, {
          variableName: "discord",
          credentialId: "discord-app",
          commandName: "ask",
          ephemeral: false,
        }),
        node("discord-reply", NodeType.SEND_DISCORD_REPLY, {
          variableName: "discordReply",
          text: "{{aiText.text}}",
        }),
      ],
      edges: [
        {
          id: "discord-edge",
          source: "discord-trigger",
          target: "discord-reply",
        },
      ],
    };

    await save(state, input);
    const publicId = state.discordEndpoints[0]?.publicId;
    await save(state, input);

    const storedData = state.nodes.map((item) => item.data);
    assert.equal(
      JSON.stringify(storedData).toLowerCase().includes("token"),
      false,
    );
    assert.deepEqual(
      state.nodes.find((item) => item.id === "discord-trigger")?.data,
      {
        variableName: "discord",
        credentialId: "discord-app",
        commandName: "ask",
        ephemeral: false,
      },
    );
    assert.equal(state.discordEndpoints.length, 1);
    assert.equal(state.discordEndpoints[0]?.publicId, publicId);
    assert.equal(state.discordEndpoints[0]?.enabled, true);
    assert.equal(state.discordEndpoints[0]?.commandName, "ask");
  });

  it("rejects Send Discord Reply without a Discord Trigger", () => {
    const input = manualGraph();
    input.nodes.push(
      node("discord-reply", NodeType.SEND_DISCORD_REPLY, {
        variableName: "discordReply",
        text: "Hello",
      }),
    );
    input.edges.push({
      id: "discord-edge",
      source: "http-1",
      target: "discord-reply",
    });

    assert.throws(
      () => validateWorkflowGraph(input.nodes, input.edges),
      /Send Discord Reply requires a Discord Trigger/,
    );
  });
});
