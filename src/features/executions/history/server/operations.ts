import type {
  NodeExecutionStatus,
  NodeType,
  Prisma,
  WorkflowExecutionStatus,
} from "@/generated/prisma";
import {
  createSafeNodeResultSummary,
  sanitizeExecutionError,
} from "../lib/presentation";
import type { ExecutionsListInput } from "../schema";

export type ExecutionListRecord = {
  id: string;
  workflowId: string;
  workflowName: string;
  triggerNodeId: string;
  triggerNodeName: string | null;
  triggerNodeType: NodeType | null;
  status: WorkflowExecutionStatus;
  error: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type NodeExecutionRecord = {
  id: string;
  nodeId: string;
  nodeName: string | null;
  nodeType: NodeType | null;
  status: NodeExecutionStatus;
  result: Prisma.JsonValue | null;
  error: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ExecutionDetailRecord = ExecutionListRecord & {
  nodeExecutions: NodeExecutionRecord[];
};

type ExecutionListQuery = {
  userId: string;
  page: number;
  pageSize: number;
  search: string;
  status?: WorkflowExecutionStatus;
  workflowId?: string;
};

export type ExecutionHistoryRepository = {
  listOwned: (input: ExecutionListQuery) => Promise<ExecutionListRecord[]>;
  countOwned: (
    input: Omit<ExecutionListQuery, "page" | "pageSize">,
  ) => Promise<number>;
  findOwned: (
    id: string,
    userId: string,
  ) => Promise<ExecutionDetailRecord | null>;
  listWorkflowOptions: (
    userId: string,
  ) => Promise<Array<{ id: string; name: string }>>;
};

export class ExecutionNotFoundError extends Error {
  constructor() {
    super("Execution not found.");
    this.name = "ExecutionNotFoundError";
  }
}

const toSafeListItem = (execution: ExecutionListRecord) => ({
  ...execution,
  error: sanitizeExecutionError(execution.error),
});

export const createExecutionHistoryOperations = (
  repository: ExecutionHistoryRepository,
) => ({
  async list(input: ExecutionsListInput & { userId: string }) {
    const query = {
      userId: input.userId,
      page: input.page,
      pageSize: input.pageSize,
      search: input.search,
      ...(input.status === "ALL" ? {} : { status: input.status }),
      ...(input.workflowId ? { workflowId: input.workflowId } : {}),
    };
    const countQuery = {
      userId: query.userId,
      search: query.search,
      ...(query.status ? { status: query.status } : {}),
      ...(query.workflowId ? { workflowId: query.workflowId } : {}),
    };

    const [items, totalCount] = await Promise.all([
      repository.listOwned(query),
      repository.countOwned(countQuery),
    ]);
    const totalPages = Math.ceil(totalCount / input.pageSize);

    return {
      items: items.map(toSafeListItem),
      page: input.page,
      pageSize: input.pageSize,
      totalCount,
      totalPages,
      hasNextPage: input.page < totalPages,
      hasPreviousPage: input.page > 1,
    };
  },

  async getOne(input: { id: string; userId: string }) {
    const execution = await repository.findOwned(input.id, input.userId);
    if (!execution) {
      throw new ExecutionNotFoundError();
    }

    return {
      ...toSafeListItem(execution),
      nodeExecutions: execution.nodeExecutions.map((node) => ({
        id: node.id,
        nodeId: node.nodeId,
        nodeName: node.nodeName,
        nodeType: node.nodeType,
        status: node.status,
        error: sanitizeExecutionError(node.error),
        resultSummary: createSafeNodeResultSummary(node.nodeType, node.result),
        startedAt: node.startedAt,
        completedAt: node.completedAt,
        createdAt: node.createdAt,
        updatedAt: node.updatedAt,
      })),
    };
  },

  listWorkflowOptions(userId: string) {
    return repository.listWorkflowOptions(userId);
  },
});
