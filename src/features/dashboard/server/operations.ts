import { sanitizeExecutionError } from "@/features/executions/history/lib/presentation";
import { WorkflowExecutionStatus } from "@/generated/prisma";

export const DASHBOARD_RANGE_DAYS = 7;
export const DASHBOARD_RECENT_LIMIT = 5;

export type DashboardStatusCount = {
  status: WorkflowExecutionStatus;
  count: number;
};

export type DashboardRecentExecutionRecord = {
  id: string;
  workflowId: string;
  workflowName: string;
  status: WorkflowExecutionStatus;
  error: string | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
};

export type DashboardRecentWorkflowRecord = {
  id: string;
  name: string;
  isActive: boolean;
  nodeCount: number;
  updatedAt: Date;
};

export type DashboardRepository = {
  countWorkflows: (userId: string) => Promise<number>;
  groupExecutionsByStatus: (userId: string) => Promise<DashboardStatusCount[]>;
  listExecutionDates: (input: {
    userId: string;
    since: Date;
    before: Date;
  }) => Promise<Date[]>;
  listRecentExecutions: (
    userId: string,
    take: number,
  ) => Promise<DashboardRecentExecutionRecord[]>;
  listRecentWorkflows: (
    userId: string,
    take: number,
  ) => Promise<DashboardRecentWorkflowRecord[]>;
};

const dashboardStatuses = [
  WorkflowExecutionStatus.SUCCESS,
  WorkflowExecutionStatus.FAILED,
  WorkflowExecutionStatus.RUNNING,
  WorkflowExecutionStatus.PENDING,
] as const;

const startOfUtcDay = (date: Date) =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );

const addUtcDays = (date: Date, days: number) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

const toDateKey = (date: Date) => date.toISOString().slice(0, 10);

export const createDashboardOperations = (
  repository: DashboardRepository,
  now: () => Date = () => new Date(),
) => ({
  async getOverview(userId: string) {
    const today = startOfUtcDay(now());
    const since = addUtcDays(today, -(DASHBOARD_RANGE_DAYS - 1));
    const before = addUtcDays(today, 1);

    const [
      workflowCount,
      groupedStatuses,
      executionDates,
      recentExecutionRecords,
      recentWorkflowRecords,
    ] = await Promise.all([
      repository.countWorkflows(userId),
      repository.groupExecutionsByStatus(userId),
      repository.listExecutionDates({ userId, since, before }),
      repository.listRecentExecutions(userId, DASHBOARD_RECENT_LIMIT),
      repository.listRecentWorkflows(userId, DASHBOARD_RECENT_LIMIT),
    ]);

    const statusCounts = new Map<WorkflowExecutionStatus, number>(
      dashboardStatuses.map((status) => [status, 0]),
    );
    for (const group of groupedStatuses) {
      statusCounts.set(
        group.status,
        (statusCounts.get(group.status) ?? 0) + group.count,
      );
    }

    const executionsByStatus = dashboardStatuses.map((status) => ({
      status,
      count: statusCounts.get(status) ?? 0,
    }));
    const executions = executionsByStatus.reduce(
      (total, group) => total + group.count,
      0,
    );
    const successfulExecutions =
      statusCounts.get(WorkflowExecutionStatus.SUCCESS) ?? 0;
    const failedExecutions =
      statusCounts.get(WorkflowExecutionStatus.FAILED) ?? 0;
    const successRate =
      executions === 0
        ? 0
        : Math.round((successfulExecutions / executions) * 1000) / 10;

    const executionsPerDay = new Map<string, number>();
    for (const date of executionDates) {
      const key = toDateKey(date);
      executionsPerDay.set(key, (executionsPerDay.get(key) ?? 0) + 1);
    }

    const executionsOverTime = Array.from(
      { length: DASHBOARD_RANGE_DAYS },
      (_, index) => {
        const date = toDateKey(addUtcDays(since, index));
        return { date, count: executionsPerDay.get(date) ?? 0 };
      },
    );

    return {
      totals: {
        workflows: workflowCount,
        executions,
        successfulExecutions,
        failedExecutions,
        successRate,
      },
      executionsOverTime,
      executionsByStatus,
      recentExecutions: recentExecutionRecords.map((execution) => ({
        id: execution.id,
        workflowId: execution.workflowId,
        workflowName: execution.workflowName,
        status: execution.status,
        error: sanitizeExecutionError(execution.error),
        startedAt: execution.startedAt,
        completedAt: execution.completedAt,
        createdAt: execution.createdAt,
      })),
      recentWorkflows: recentWorkflowRecords.map((workflow) => ({
        id: workflow.id,
        name: workflow.name,
        isActive: workflow.isActive,
        nodeCount: workflow.nodeCount,
        updatedAt: workflow.updatedAt,
      })),
    };
  },
});
