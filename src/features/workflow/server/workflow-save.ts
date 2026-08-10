import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { isTriggerNodeType } from "@/config/node-types";
import {
  discordTriggerNodeDataSchema,
  sendDiscordReplyNodeDataSchema,
} from "@/features/discord/schema";
import { aiTextGenerationNodeDataSchema } from "@/features/executions/ai-text-generation/schema";
import {
  sendTelegramMessageNodeDataSchema,
  telegramTriggerNodeDataSchema,
} from "@/features/telegram/schema";
import { googleFormsTriggerNodeDataSchema } from "@/features/triggers/google-forms/schema";
import { NodeType, type Prisma, type Workflow } from "@/generated/prisma";

const workflowNodeInputSchema = z.object({
  id: z.string().min(1),
  type: z.enum(NodeType),
  position: z.object({ x: z.number(), y: z.number() }),
  data: z.record(z.string(), z.unknown()).optional(),
});

const workflowEdgeInputSchema = z.object({
  id: z.string().min(1),
  source: z.string().min(1),
  target: z.string().min(1),
  sourceHandle: z.string().nullish(),
  targetHandle: z.string().nullish(),
});

const addDuplicateIdIssue = (
  values: Array<{ id: string }>,
  kind: "Node" | "Edge",
  ctx: z.RefinementCtx,
  path: ["nodes"] | ["edges"],
) => {
  const ids = new Set<string>();
  for (const value of values) {
    if (ids.has(value.id)) {
      ctx.addIssue({
        code: "custom",
        message: `${kind} IDs must be unique within a workflow payload.`,
        path,
      });
      return;
    }
    ids.add(value.id);
  }
};

export const workflowUpdateInputSchema = z
  .object({
    id: z.string().min(1),
    nodes: z.array(workflowNodeInputSchema),
    edges: z.array(workflowEdgeInputSchema),
  })
  .superRefine((input, ctx) => {
    addDuplicateIdIssue(input.nodes, "Node", ctx, ["nodes"]);
    addDuplicateIdIssue(input.edges, "Edge", ctx, ["edges"]);
  });

export type WorkflowUpdateInput = z.infer<typeof workflowUpdateInputSchema>;
export type WorkflowNodeInput = WorkflowUpdateInput["nodes"][number];
export type WorkflowEdgeInput = WorkflowUpdateInput["edges"][number];

type NormalizeWorkflowNodesOptions = {
  allowUnconfiguredCredentials?: boolean;
};

export const normalizeWorkflowNodes = (
  nodes: WorkflowNodeInput[],
  options: NormalizeWorkflowNodesOptions = {},
): WorkflowNodeInput[] =>
  nodes.map((node) => {
    const schema =
      node.type === NodeType.AI_TEXT_GENERATION
        ? aiTextGenerationNodeDataSchema
        : node.type === NodeType.TELEGRAM_TRIGGER
          ? telegramTriggerNodeDataSchema
          : node.type === NodeType.SEND_TELEGRAM_MESSAGE
            ? sendTelegramMessageNodeDataSchema
            : node.type === NodeType.DISCORD_TRIGGER
              ? discordTriggerNodeDataSchema
              : node.type === NodeType.SEND_DISCORD_REPLY
                ? sendDiscordReplyNodeDataSchema
                : node.type === NodeType.googleFormsTrigger
                  ? googleFormsTriggerNodeDataSchema
                  : null;
    if (!schema) {
      return node;
    }

    const isCredentialDraft =
      options.allowUnconfiguredCredentials &&
      (node.type === NodeType.TELEGRAM_TRIGGER ||
        node.type === NodeType.SEND_TELEGRAM_MESSAGE ||
        node.type === NodeType.DISCORD_TRIGGER) &&
      (node.data as { credentialId?: unknown } | undefined)?.credentialId ===
        null;
    const dataToValidate = isCredentialDraft
      ? { ...node.data, credentialId: node.id }
      : (node.data ?? {});
    const parsed = schema.safeParse(dataToValidate);
    if (!parsed.success) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message:
          parsed.error.issues[0]?.message ??
          `${node.type} node settings are invalid.`,
      });
    }
    return {
      ...node,
      data: isCredentialDraft
        ? { ...parsed.data, credentialId: null }
        : parsed.data,
    };
  });

export const validateWorkflowGraph = (
  nodes: WorkflowNodeInput[],
  edges: WorkflowEdgeInput[],
) => {
  const triggerNodes = nodes.filter((node) => isTriggerNodeType(node.type));
  if (triggerNodes.length > 1) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "A workflow can contain only one trigger.",
    });
  }

  const triggerNodeId = triggerNodes[0]?.id;
  if (triggerNodeId && edges.some((edge) => edge.target === triggerNodeId)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "A trigger must be the first node in a workflow.",
    });
  }

  if (
    nodes.some((node) => node.type === NodeType.SEND_DISCORD_REPLY) &&
    triggerNodes[0]?.type !== NodeType.DISCORD_TRIGGER
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Send Discord Reply requires a Discord Trigger.",
    });
  }

  const nodeIds = new Set(nodes.map((node) => node.id));
  if (
    edges.some((edge) => !nodeIds.has(edge.source) || !nodeIds.has(edge.target))
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Every edge must connect nodes in this workflow.",
    });
  }

  const connectionKeys = new Set<string>();
  for (const edge of edges) {
    const key = [
      edge.source,
      edge.target,
      edge.sourceHandle || "main",
      edge.targetHandle || "main",
    ].join("\u0000");
    if (connectionKeys.has(key)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Workflow connections must be unique.",
      });
    }
    connectionKeys.add(key);
  }

  const variableNames = new Set<string>();
  for (const node of nodes) {
    const data =
      typeof node.data === "object" &&
      node.data !== null &&
      !Array.isArray(node.data)
        ? node.data
        : null;
    const variableName =
      typeof data?.variableName === "string"
        ? data.variableName.trim()
        : undefined;
    if (!variableName) {
      continue;
    }
    if (variableNames.has(variableName)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `Workflow variable "${variableName}" must be unique.`,
      });
    }
    variableNames.add(variableName);
  }
};

const telegramCredentialIds = (nodes: WorkflowNodeInput[]) => [
  ...new Set(
    nodes.flatMap((node) => {
      if (
        node.type !== NodeType.TELEGRAM_TRIGGER &&
        node.type !== NodeType.SEND_TELEGRAM_MESSAGE
      ) {
        return [];
      }
      const data = node.data as { credentialId?: unknown };
      return typeof data.credentialId === "string" ? [data.credentialId] : [];
    }),
  ),
];

const discordCredentialIds = (nodes: WorkflowNodeInput[]) => [
  ...new Set(
    nodes.flatMap((node) => {
      if (node.type !== NodeType.DISCORD_TRIGGER) {
        return [];
      }
      const data = node.data as { credentialId?: unknown };
      return typeof data.credentialId === "string" ? [data.credentialId] : [];
    }),
  ),
];

const withoutObsoleteIds = (ids: string[]) =>
  ids.length > 0 ? { id: { notIn: ids } } : {};

export const synchronizeWorkflowSave = async ({
  tx,
  input,
  nodes,
  userId,
}: {
  tx: Prisma.TransactionClient;
  input: WorkflowUpdateInput;
  nodes: WorkflowNodeInput[];
  userId: string;
}): Promise<Workflow> => {
  const workflow = await tx.workflow.findUnique({
    where: { id: input.id, userId },
  });
  if (!workflow) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Workflow not found.",
    });
  }

  const nodeIds = nodes.map((node) => node.id);
  const edgeIds = input.edges.map((edge) => edge.id);
  const [storedNodes, storedEdges] = await Promise.all([
    tx.node.findMany({
      where: { id: { in: nodeIds } },
      select: { id: true, workflowId: true },
    }),
    tx.connection.findMany({
      where: { id: { in: edgeIds } },
      select: {
        id: true,
        workflowId: true,
        fromNodeId: true,
        toNodeId: true,
        fromOutput: true,
        toInput: true,
      },
    }),
  ]);

  const foreignNode = storedNodes.find((node) => node.workflowId !== input.id);
  if (foreignNode) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Node ID "${foreignNode.id}" belongs to another workflow.`,
    });
  }

  const foreignEdge = storedEdges.find((edge) => edge.workflowId !== input.id);
  if (foreignEdge) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Edge ID "${foreignEdge.id}" belongs to another workflow.`,
    });
  }

  const credentialIds = telegramCredentialIds(nodes);
  if (credentialIds.length > 0) {
    const ownedCredentials = await tx.credential.count({
      where: {
        id: { in: credentialIds },
        userId,
        provider: "TELEGRAM_BOT",
      },
    });
    if (ownedCredentials !== credentialIds.length) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "A selected Telegram credential is unavailable.",
      });
    }
  }

  const selectedDiscordCredentialIds = discordCredentialIds(nodes);
  if (selectedDiscordCredentialIds.length > 0) {
    const ownedCredentials = await tx.credential.count({
      where: {
        id: { in: selectedDiscordCredentialIds },
        userId,
        provider: "DISCORD_APP",
      },
    });
    if (ownedCredentials !== selectedDiscordCredentialIds.length) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "A selected Discord credential is unavailable.",
      });
    }
  }

  const existingNodeIds = new Set(storedNodes.map((node) => node.id));
  const existingEdges = new Map(storedEdges.map((edge) => [edge.id, edge]));
  const changedEdgeIds = input.edges.flatMap((edge) => {
    const stored = existingEdges.get(edge.id);
    if (
      !stored ||
      (stored.fromNodeId === edge.source &&
        stored.toNodeId === edge.target &&
        stored.fromOutput === (edge.sourceHandle || "main") &&
        stored.toInput === (edge.targetHandle || "main"))
    ) {
      return [];
    }
    return [edge.id];
  });

  await tx.connection.deleteMany({
    where: {
      workflowId: input.id,
      ...withoutObsoleteIds(edgeIds),
    },
  });
  if (changedEdgeIds.length > 0) {
    await tx.connection.deleteMany({
      where: {
        workflowId: input.id,
        id: { in: changedEdgeIds },
      },
    });
  }

  await tx.node.deleteMany({
    where: {
      workflowId: input.id,
      ...withoutObsoleteIds(nodeIds),
    },
  });

  for (const node of nodes) {
    const data = {
      name: node.type,
      type: node.type,
      position: node.position,
      data: (node.data ?? {}) as Prisma.InputJsonValue,
    };
    if (existingNodeIds.has(node.id)) {
      await tx.node.update({
        where: { id: node.id },
        data,
      });
    } else {
      await tx.node.create({
        data: {
          id: node.id,
          workflowId: input.id,
          ...data,
        },
      });
    }
  }

  const changedEdgeIdSet = new Set(changedEdgeIds);
  for (const edge of input.edges) {
    if (existingEdges.has(edge.id) && !changedEdgeIdSet.has(edge.id)) {
      continue;
    }
    await tx.connection.create({
      data: {
        id: edge.id,
        workflowId: input.id,
        fromNodeId: edge.source,
        toNodeId: edge.target,
        fromOutput: edge.sourceHandle || "main",
        toInput: edge.targetHandle || "main",
      },
    });
  }

  const googleFormsTriggerNodeIds = nodes
    .filter((node) => node.type === NodeType.googleFormsTrigger)
    .map((node) => node.id);

  await tx.googleFormsWebhook.updateMany({
    where: {
      workflowId: input.id,
      userId,
      enabled: true,
      triggerNodeId: { notIn: googleFormsTriggerNodeIds },
    },
    data: { enabled: false },
  });

  const telegramTriggers = nodes.flatMap((node) => {
    if (node.type !== NodeType.TELEGRAM_TRIGGER) {
      return [];
    }
    const credentialId = (node.data as { credentialId?: unknown }).credentialId;
    return typeof credentialId === "string"
      ? [{ nodeId: node.id, credentialId }]
      : [];
  });
  await tx.telegramWebhook.updateMany({
    where: {
      workflowId: input.id,
      userId,
      enabled: true,
      triggerNodeId: {
        notIn: telegramTriggers.map((trigger) => trigger.nodeId),
      },
    },
    data: { enabled: false },
  });
  for (const trigger of telegramTriggers) {
    await tx.telegramWebhook.updateMany({
      where: {
        workflowId: input.id,
        userId,
        triggerNodeId: trigger.nodeId,
        credentialId: { not: trigger.credentialId },
      },
      data: { enabled: false },
    });
  }

  const discordTriggers = nodes.flatMap((node) => {
    if (node.type !== NodeType.DISCORD_TRIGGER) {
      return [];
    }
    const data = node.data as {
      credentialId?: unknown;
      commandName?: unknown;
    };
    const credentialId = data.credentialId;
    return typeof credentialId === "string"
      ? [
          {
            nodeId: node.id,
            credentialId,
            commandName:
              typeof data.commandName === "string" ? data.commandName : "ask",
          },
        ]
      : [];
  });
  await tx.discordInteractionEndpoint.updateMany({
    where: {
      workflowId: input.id,
      userId,
      enabled: true,
      triggerNodeId: {
        notIn: discordTriggers.map((trigger) => trigger.nodeId),
      },
    },
    data: { enabled: false },
  });
  for (const trigger of discordTriggers) {
    await tx.discordInteractionEndpoint.updateMany({
      where: {
        workflowId: input.id,
        userId,
        triggerNodeId: trigger.nodeId,
        credentialId: { not: trigger.credentialId },
      },
      data: { enabled: false },
    });

    await tx.discordInteractionEndpoint.upsert({
      where: {
        workflowId_triggerNodeId: {
          workflowId: input.id,
          triggerNodeId: trigger.nodeId,
        },
      },
      create: {
        publicId: createId(),
        enabled: workflow.isActive,
        commandName: trigger.commandName,
        userId,
        workflowId: input.id,
        triggerNodeId: trigger.nodeId,
        credentialId: trigger.credentialId,
      },
      update: {
        enabled: workflow.isActive,
        commandName: trigger.commandName,
        credentialId: trigger.credentialId,
      },
    });
  }

  return tx.workflow.update({
    where: { id: input.id },
    data: { updatedAt: new Date() },
  });
};
