import { TRPCError } from "@trpc/server";
import type { NodeType, Prisma } from "@/generated/prisma";
import prisma from "@/lib/db";
import { createTRPCRouter, ProtectedProcedure } from "@/trpc/init";
import { executionIdInputSchema, executionsListInputSchema } from "../schema";
import {
  createExecutionHistoryOperations,
  type ExecutionDetailRecord,
  type ExecutionHistoryRepository,
  type ExecutionListRecord,
  ExecutionNotFoundError,
} from "./operations";

type WorkflowNodeIdentity = {
  id: string;
  name: string;
  type: NodeType;
};

const findNodeIdentity = (nodes: WorkflowNodeIdentity[], nodeId: string) =>
  nodes.find((node) => node.id === nodeId);

const toExecutionListRecord = (execution: {
  id: string;
  workflowId: string;
  triggerNodeId: string;
  status: ExecutionListRecord["status"];
  error: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  workflow: {
    name: string;
    nodes: WorkflowNodeIdentity[];
  };
}): ExecutionListRecord => {
  const triggerNode = findNodeIdentity(
    execution.workflow.nodes,
    execution.triggerNodeId,
  );

  return {
    id: execution.id,
    workflowId: execution.workflowId,
    workflowName: execution.workflow.name,
    triggerNodeId: execution.triggerNodeId,
    triggerNodeName: triggerNode?.name ?? null,
    triggerNodeType: triggerNode?.type ?? null,
    status: execution.status,
    error: execution.error,
    startedAt: execution.startedAt,
    completedAt: execution.completedAt,
    createdAt: execution.createdAt,
    updatedAt: execution.updatedAt,
  };
};

const executionSelect = {
  id: true,
  workflowId: true,
  triggerNodeId: true,
  status: true,
  error: true,
  startedAt: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
  workflow: {
    select: {
      name: true,
      nodes: {
        select: { id: true, name: true, type: true },
      },
    },
  },
} satisfies Prisma.WorkflowExecutionSelect;

const createWhere = (input: {
  userId: string;
  search: string;
  status?: ExecutionListRecord["status"];
  workflowId?: string;
}): Prisma.WorkflowExecutionWhereInput => ({
  userId: input.userId,
  ...(input.status ? { status: input.status } : {}),
  ...(input.workflowId ? { workflowId: input.workflowId } : {}),
  ...(input.search
    ? {
        workflow: {
          name: { contains: input.search, mode: "insensitive" },
        },
      }
    : {}),
});

const repository: ExecutionHistoryRepository = {
  async listOwned(input) {
    const executions = await prisma.workflowExecution.findMany({
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      where: createWhere(input),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: executionSelect,
    });

    return executions.map(toExecutionListRecord);
  },
  countOwned: (input) =>
    prisma.workflowExecution.count({ where: createWhere(input) }),
  async findOwned(id, userId) {
    const execution = await prisma.workflowExecution.findFirst({
      where: { id, userId },
      select: {
        ...executionSelect,
        nodeExecutions: {
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            nodeId: true,
            status: true,
            result: true,
            error: true,
            startedAt: true,
            completedAt: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    if (!execution) {
      return null;
    }

    const base = toExecutionListRecord(execution);
    const nodes = execution.workflow.nodes;
    return {
      ...base,
      nodeExecutions: execution.nodeExecutions.map((node) => {
        const identity = findNodeIdentity(nodes, node.nodeId);
        return {
          ...node,
          nodeName: identity?.name ?? null,
          nodeType: identity?.type ?? null,
          startedAt: node.status === "PENDING" ? null : node.startedAt,
        };
      }),
    } satisfies ExecutionDetailRecord;
  },
  listWorkflowOptions: (userId) =>
    prisma.workflow.findMany({
      where: { userId },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, name: true },
    }),
};

const operations = createExecutionHistoryOperations(repository);

const runSafely = async <T>(operation: () => Promise<T>) => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof ExecutionNotFoundError) {
      throw new TRPCError({ code: "NOT_FOUND", message: error.message });
    }
    throw error;
  }
};

export const executionsRouter = createTRPCRouter({
  getMany: ProtectedProcedure.input(executionsListInputSchema).query(
    ({ ctx, input }) => operations.list({ ...input, userId: ctx.auth.user.id }),
  ),
  getOne: ProtectedProcedure.input(executionIdInputSchema).query(
    ({ ctx, input }) =>
      runSafely(() =>
        operations.getOne({ id: input.id, userId: ctx.auth.user.id }),
      ),
  ),
  getWorkflowOptions: ProtectedProcedure.query(({ ctx }) =>
    operations.listWorkflowOptions(ctx.auth.user.id),
  ),
});
