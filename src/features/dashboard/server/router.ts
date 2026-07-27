import type { Prisma } from "@/generated/prisma";
import prisma from "@/lib/db";
import { createTRPCRouter, ProtectedProcedure } from "@/trpc/init";
import {
  createDashboardOperations,
  type DashboardRepository,
} from "./operations";

const recentExecutionSelect = {
  id: true,
  workflowId: true,
  status: true,
  error: true,
  startedAt: true,
  completedAt: true,
  createdAt: true,
  workflow: {
    select: {
      name: true,
    },
  },
} satisfies Prisma.WorkflowExecutionSelect;

const repository: DashboardRepository = {
  countWorkflows: (userId) =>
    prisma.workflow.count({
      where: { userId },
    }),
  async groupExecutionsByStatus(userId) {
    const groups = await prisma.workflowExecution.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    });

    return groups.map((group) => ({
      status: group.status,
      count: group._count._all,
    }));
  },
  async listExecutionDates({ userId, since, before }) {
    const executions = await prisma.workflowExecution.findMany({
      where: {
        userId,
        createdAt: {
          gte: since,
          lt: before,
        },
      },
      select: { createdAt: true },
    });

    return executions.map((execution) => execution.createdAt);
  },
  async listRecentExecutions(userId, take) {
    const executions = await prisma.workflowExecution.findMany({
      where: { userId },
      take,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: recentExecutionSelect,
    });

    return executions.map((execution) => ({
      id: execution.id,
      workflowId: execution.workflowId,
      workflowName: execution.workflow.name,
      status: execution.status,
      error: execution.error,
      startedAt: execution.startedAt,
      completedAt: execution.completedAt,
      createdAt: execution.createdAt,
    }));
  },
  async listRecentWorkflows(userId, take) {
    const workflows = await prisma.workflow.findMany({
      where: { userId },
      take,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        name: true,
        isActive: true,
        updatedAt: true,
        _count: {
          select: { nodes: true },
        },
      },
    });

    return workflows.map((workflow) => ({
      id: workflow.id,
      name: workflow.name,
      isActive: workflow.isActive,
      nodeCount: workflow._count.nodes,
      updatedAt: workflow.updatedAt,
    }));
  },
};

const operations = createDashboardOperations(repository);

export const dashboardRouter = createTRPCRouter({
  getOverview: ProtectedProcedure.query(({ ctx }) =>
    operations.getOverview(ctx.auth.user.id),
  ),
});
