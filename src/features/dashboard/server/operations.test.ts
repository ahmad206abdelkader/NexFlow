import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WorkflowExecutionStatus } from "@/generated/prisma";
import {
  createDashboardOperations,
  type DashboardRecentExecutionRecord,
  type DashboardRecentWorkflowRecord,
  type DashboardRepository,
} from "./operations";

const now = new Date("2026-07-27T15:30:00.000Z");
const at = (day: number, hour = 10) =>
  new Date(
    `2026-07-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00.000Z`,
  );

type StoredExecution = DashboardRecentExecutionRecord & {
  userId: string;
  credential?: { encryptedSecret: string };
  nodeExecutions?: Array<{ result: unknown; error: string }>;
  providerError?: string;
};

type StoredWorkflow = DashboardRecentWorkflowRecord & {
  userId: string;
  nodes?: Array<{ data: unknown }>;
};

const workflows: StoredWorkflow[] = [
  ...[21, 22, 23, 24, 25, 26, 27].map((day) => ({
    id: `workflow-${day}`,
    userId: "user-1",
    name: `Workflow ${day}`,
    isActive: day % 2 === 1,
    nodeCount: day - 20,
    updatedAt: at(day),
  })),
  {
    id: "foreign-workflow",
    userId: "user-2",
    name: "Private foreign workflow",
    isActive: true,
    nodeCount: 99,
    updatedAt: at(27, 23),
  },
];

const executions: StoredExecution[] = [
  {
    id: "execution-21",
    userId: "user-1",
    workflowId: "workflow-21",
    workflowName: "Workflow 21",
    status: WorkflowExecutionStatus.PENDING,
    error: null,
    startedAt: null,
    completedAt: null,
    createdAt: at(21),
  },
  {
    id: "execution-23-a",
    userId: "user-1",
    workflowId: "workflow-23",
    workflowName: "Workflow 23",
    status: WorkflowExecutionStatus.SUCCESS,
    error: null,
    startedAt: at(23, 9),
    completedAt: at(23, 10),
    createdAt: at(23, 9),
  },
  {
    id: "execution-23-b",
    userId: "user-1",
    workflowId: "workflow-23",
    workflowName: "Workflow 23",
    status: WorkflowExecutionStatus.FAILED,
    error: "Request failed",
    startedAt: at(23, 10),
    completedAt: at(23, 11),
    createdAt: at(23, 10),
  },
  {
    id: "execution-24",
    userId: "user-1",
    workflowId: "workflow-24",
    workflowName: "Workflow 24",
    status: WorkflowExecutionStatus.RUNNING,
    error: null,
    startedAt: at(24),
    completedAt: null,
    createdAt: at(24),
  },
  {
    id: "execution-25",
    userId: "user-1",
    workflowId: "workflow-25",
    workflowName: "Workflow 25",
    status: WorkflowExecutionStatus.SUCCESS,
    error: null,
    startedAt: at(25),
    completedAt: at(25, 11),
    createdAt: at(25),
  },
  {
    id: "execution-26",
    userId: "user-1",
    workflowId: "workflow-26",
    workflowName: "Workflow 26",
    status: WorkflowExecutionStatus.SUCCESS,
    error: null,
    startedAt: at(26),
    completedAt: at(26, 11),
    createdAt: at(26),
  },
  {
    id: "execution-27",
    userId: "user-1",
    workflowId: "workflow-27",
    workflowName: "Workflow 27",
    status: WorkflowExecutionStatus.FAILED,
    error:
      "Provider failed. authorization=Bearer private-token Response body: api_key=private-key",
    startedAt: at(27),
    completedAt: at(27, 11),
    createdAt: at(27),
    credential: { encryptedSecret: "encrypted-private-token" },
    nodeExecutions: [
      {
        result: { apiKey: "private-key", output: "sensitive output" },
        error: "stack trace with private-token",
      },
    ],
    providerError: "full private provider response",
  },
  {
    id: "foreign-execution",
    userId: "user-2",
    workflowId: "foreign-workflow",
    workflowName: "Private foreign workflow",
    status: WorkflowExecutionStatus.SUCCESS,
    error: null,
    startedAt: at(27, 22),
    completedAt: at(27, 23),
    createdAt: at(27, 22),
  },
];

const createRepository = (
  storedWorkflows: StoredWorkflow[] = workflows,
  storedExecutions: StoredExecution[] = executions,
) => {
  const observedUserIds: string[] = [];
  const observe = (userId: string) => {
    observedUserIds.push(userId);
    return userId;
  };

  const repository: DashboardRepository = {
    countWorkflows: async (userId) =>
      storedWorkflows.filter((workflow) => workflow.userId === observe(userId))
        .length,
    groupExecutionsByStatus: async (userId) => {
      const counts = new Map<WorkflowExecutionStatus, number>();
      for (const execution of storedExecutions.filter(
        (item) => item.userId === observe(userId),
      )) {
        counts.set(execution.status, (counts.get(execution.status) ?? 0) + 1);
      }
      return [...counts].map(([status, count]) => ({ status, count }));
    },
    listExecutionDates: async ({ userId, since, before }) =>
      storedExecutions
        .filter(
          (execution) =>
            execution.userId === observe(userId) &&
            execution.createdAt >= since &&
            execution.createdAt < before,
        )
        .map((execution) => execution.createdAt),
    listRecentExecutions: async (userId, take) =>
      storedExecutions
        .filter((execution) => execution.userId === observe(userId))
        .sort(
          (left, right) =>
            right.createdAt.getTime() - left.createdAt.getTime() ||
            right.id.localeCompare(left.id),
        )
        .slice(0, take),
    listRecentWorkflows: async (userId, take) =>
      storedWorkflows
        .filter((workflow) => workflow.userId === observe(userId))
        .sort(
          (left, right) =>
            right.updatedAt.getTime() - left.updatedAt.getTime() ||
            right.id.localeCompare(left.id),
        )
        .slice(0, take),
  };

  return { repository, observedUserIds };
};

describe("dashboard operations", () => {
  it("scopes every repository query to the authenticated user", async () => {
    const { repository, observedUserIds } = createRepository();
    const result = await createDashboardOperations(
      repository,
      () => now,
    ).getOverview("user-1");

    assert.deepEqual([...new Set(observedUserIds)], ["user-1"]);
    assert.equal(
      JSON.stringify(result).includes("Private foreign workflow"),
      false,
    );
    assert.equal(result.totals.workflows, 7);
    assert.equal(result.totals.executions, 7);
  });

  it("calculates success and failure totals, success rate, and status groups", async () => {
    const { repository } = createRepository();
    const result = await createDashboardOperations(
      repository,
      () => now,
    ).getOverview("user-1");

    assert.equal(result.totals.successfulExecutions, 3);
    assert.equal(result.totals.failedExecutions, 2);
    assert.equal(result.totals.successRate, 42.9);
    assert.deepEqual(result.executionsByStatus, [
      { status: WorkflowExecutionStatus.SUCCESS, count: 3 },
      { status: WorkflowExecutionStatus.FAILED, count: 2 },
      { status: WorkflowExecutionStatus.RUNNING, count: 1 },
      { status: WorkflowExecutionStatus.PENDING, count: 1 },
    ]);
  });

  it("aggregates seven UTC calendar days and fills missing dates with zero", async () => {
    const { repository } = createRepository();
    const result = await createDashboardOperations(
      repository,
      () => now,
    ).getOverview("user-1");

    assert.deepEqual(result.executionsOverTime, [
      { date: "2026-07-21", count: 1 },
      { date: "2026-07-22", count: 0 },
      { date: "2026-07-23", count: 2 },
      { date: "2026-07-24", count: 1 },
      { date: "2026-07-25", count: 1 },
      { date: "2026-07-26", count: 1 },
      { date: "2026-07-27", count: 1 },
    ]);
  });

  it("returns only the latest five executions and workflows", async () => {
    const { repository } = createRepository();
    const result = await createDashboardOperations(
      repository,
      () => now,
    ).getOverview("user-1");

    assert.deepEqual(
      result.recentExecutions.map((execution) => execution.id),
      [
        "execution-27",
        "execution-26",
        "execution-25",
        "execution-24",
        "execution-23-b",
      ],
    );
    assert.deepEqual(
      result.recentWorkflows.map((workflow) => workflow.id),
      [
        "workflow-27",
        "workflow-26",
        "workflow-25",
        "workflow-24",
        "workflow-23",
      ],
    );
  });

  it("returns a complete zero-valued dashboard for an empty account", async () => {
    const { repository } = createRepository([], []);
    const result = await createDashboardOperations(
      repository,
      () => now,
    ).getOverview("new-user");

    assert.deepEqual(result.totals, {
      workflows: 0,
      executions: 0,
      successfulExecutions: 0,
      failedExecutions: 0,
      successRate: 0,
    });
    assert.equal(result.executionsOverTime.length, 7);
    assert.equal(
      result.executionsOverTime.every((item) => item.count === 0),
      true,
    );
    assert.equal(
      result.executionsByStatus.every((item) => item.count === 0),
      true,
    );
    assert.deepEqual(result.recentExecutions, []);
    assert.deepEqual(result.recentWorkflows, []);
  });

  it("whitelists recent response fields and sanitizes execution errors", async () => {
    const { repository } = createRepository();
    const result = await createDashboardOperations(
      repository,
      () => now,
    ).getOverview("user-1");
    const serialized = JSON.stringify(result);
    const failedExecution = result.recentExecutions[0];

    assert.deepEqual(Object.keys(failedExecution ?? {}).sort(), [
      "completedAt",
      "createdAt",
      "error",
      "id",
      "startedAt",
      "status",
      "workflowId",
      "workflowName",
    ]);
    assert.equal(failedExecution?.error?.includes("[REDACTED]"), true);
    assert.equal(serialized.includes("private-token"), false);
    assert.equal(serialized.includes("private-key"), false);
    assert.equal(serialized.includes("encryptedSecret"), false);
    assert.equal(serialized.includes("nodeExecutions"), false);
    assert.equal(serialized.includes("providerError"), false);
    assert.equal(serialized.includes("stack trace"), false);
  });
});
