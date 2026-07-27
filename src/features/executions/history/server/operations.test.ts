import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  NodeExecutionStatus,
  NodeType,
  WorkflowExecutionStatus,
} from "@/generated/prisma";
import {
  createExecutionHistoryOperations,
  type ExecutionDetailRecord,
  type ExecutionHistoryRepository,
  ExecutionNotFoundError,
} from "./operations";

const at = (day: number) =>
  new Date(`2026-07-${String(day).padStart(2, "0")}T10:00:00.000Z`);

const records: Array<ExecutionDetailRecord & { userId: string }> = [
  {
    id: "execution-6",
    userId: "user-1",
    workflowId: "workflow-2",
    workflowName: "Customer Follow-up",
    triggerNodeId: "trigger-2",
    triggerNodeName: "Google Forms Trigger",
    triggerNodeType: NodeType.googleFormsTrigger,
    status: WorkflowExecutionStatus.FAILED,
    error: "HTTP Request node n1 failed. api_key=private-key",
    startedAt: at(26),
    completedAt: at(26),
    createdAt: at(26),
    updatedAt: at(26),
    nodeExecutions: [],
  },
  {
    id: "execution-5",
    userId: "user-2",
    workflowId: "workflow-foreign",
    workflowName: "Foreign Workflow",
    triggerNodeId: "foreign-trigger",
    triggerNodeName: "Manual Trigger",
    triggerNodeType: NodeType.MANUAL_TRIGGER,
    status: WorkflowExecutionStatus.SUCCESS,
    error: null,
    startedAt: at(25),
    completedAt: at(25),
    createdAt: at(25),
    updatedAt: at(25),
    nodeExecutions: [],
  },
  ...[4, 3, 2, 1].map((day): ExecutionDetailRecord & { userId: string } => ({
    id: `execution-${day}`,
    userId: "user-1",
    workflowId: "workflow-1",
    workflowName: day % 2 === 0 ? "Customer Import" : "Daily Sync",
    triggerNodeId: "trigger-1",
    triggerNodeName: "Manual Trigger",
    triggerNodeType: NodeType.MANUAL_TRIGGER,
    status:
      day % 2 === 0
        ? WorkflowExecutionStatus.SUCCESS
        : WorkflowExecutionStatus.RUNNING,
    error: null,
    startedAt: at(20 + day),
    completedAt: day % 2 === 0 ? at(20 + day) : null,
    createdAt: at(20 + day),
    updatedAt: at(20 + day),
    nodeExecutions:
      day === 4
        ? [
            {
              id: "node-execution-1",
              nodeId: "http-1",
              nodeName: "HTTP Request",
              nodeType: NodeType.HTTP_REQUIST,
              status: NodeExecutionStatus.SUCCESS,
              result: {
                statusCode: 200,
                headers: { authorization: "secret" },
                data: { private: true },
              },
              error: null,
              startedAt: at(24),
              completedAt: at(24),
              createdAt: at(24),
              updatedAt: at(24),
            },
          ]
        : [],
  })),
];

const matches = (
  record: (typeof records)[number],
  input: {
    userId: string;
    search: string;
    status?: WorkflowExecutionStatus;
    workflowId?: string;
  },
) =>
  record.userId === input.userId &&
  record.workflowName.toLowerCase().includes(input.search.toLowerCase()) &&
  (!input.status || record.status === input.status) &&
  (!input.workflowId || record.workflowId === input.workflowId);

const repository: ExecutionHistoryRepository = {
  listOwned: async (input) =>
    records
      .filter((record) => matches(record, input))
      .sort(
        (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
      )
      .slice((input.page - 1) * input.pageSize, input.page * input.pageSize),
  countOwned: async (input) =>
    records.filter((record) => matches(record, input)).length,
  findOwned: async (id, userId) =>
    records.find((record) => record.id === id && record.userId === userId) ??
    null,
  listWorkflowOptions: async (userId) => {
    const options = new Map<string, string>();
    for (const record of records.filter((item) => item.userId === userId)) {
      options.set(record.workflowId, record.workflowName);
    }
    return [...options].map(([id, name]) => ({ id, name }));
  },
};

const operations = createExecutionHistoryOperations(repository);

describe("execution history operations", () => {
  it("scopes records to the user, orders newest first, and paginates", async () => {
    const first = await operations.list({
      userId: "user-1",
      page: 1,
      pageSize: 2,
      search: "",
      status: "ALL",
      workflowId: "",
    });
    const second = await operations.list({
      userId: "user-1",
      page: 2,
      pageSize: 2,
      search: "",
      status: "ALL",
      workflowId: "",
    });

    assert.deepEqual(
      first.items.map((item) => item.id),
      ["execution-6", "execution-4"],
    );
    assert.deepEqual(
      second.items.map((item) => item.id),
      ["execution-3", "execution-2"],
    );
    assert.equal(first.totalCount, 5);
    assert.equal(first.totalPages, 3);
    assert.equal(first.hasNextPage, true);
    assert.equal(second.hasPreviousPage, true);
    assert.equal(
      first.items.some((item) => item.workflowName === "Foreign Workflow"),
      false,
    );
  });

  it("filters by search, status, and workflow", async () => {
    const result = await operations.list({
      userId: "user-1",
      page: 1,
      pageSize: 10,
      search: "customer",
      status: WorkflowExecutionStatus.SUCCESS,
      workflowId: "workflow-1",
    });

    assert.deepEqual(
      result.items.map((item) => item.id),
      ["execution-4", "execution-2"],
    );
  });

  it("rejects cross-user execution access with the same not-found result", async () => {
    await assert.rejects(
      operations.getOne({ id: "execution-5", userId: "user-1" }),
      ExecutionNotFoundError,
    );
    await assert.rejects(
      operations.getOne({ id: "missing", userId: "user-1" }),
      ExecutionNotFoundError,
    );
  });

  it("returns redacted errors and allowlisted node result summaries", async () => {
    const failed = await operations.getOne({
      id: "execution-6",
      userId: "user-1",
    });
    const succeeded = await operations.getOne({
      id: "execution-4",
      userId: "user-1",
    });

    assert.equal(failed.error?.includes("private-key"), false);
    assert.deepEqual(succeeded.nodeExecutions[0]?.resultSummary, {
      status: 200,
    });
    assert.equal(JSON.stringify(succeeded).includes("authorization"), false);
    assert.equal(JSON.stringify(succeeded).includes('"private":true'), false);
  });

  it("returns workflow filter options only for the authenticated user", async () => {
    const options = await operations.listWorkflowOptions("user-1");

    assert.equal(
      options.some((item) => item.id === "workflow-foreign"),
      false,
    );
    assert.ok(options.some((item) => item.id === "workflow-1"));
    assert.ok(options.some((item) => item.id === "workflow-2"));
  });
});
