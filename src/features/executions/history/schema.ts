import { z } from "zod";
import { PAGINATION } from "@/config/constants";
import { WorkflowExecutionStatus } from "@/generated/prisma";

export const executionStatuses = [
  WorkflowExecutionStatus.PENDING,
  WorkflowExecutionStatus.RUNNING,
  WorkflowExecutionStatus.SUCCESS,
  WorkflowExecutionStatus.FAILED,
] as const;

export const executionStatusFilterValues = [
  "ALL",
  ...executionStatuses,
] as const;

export const executionsListInputSchema = z.object({
  page: z.number().int().min(1).default(PAGINATION.DEFAULT_PAGE),
  pageSize: z
    .number()
    .int()
    .min(PAGINATION.MIN_PAGE_SIZE)
    .max(PAGINATION.MAX_PAGE_SIZE)
    .default(PAGINATION.DEFAULT_PAGE_SIZE),
  search: z.string().trim().max(100).default(""),
  status: z.enum(executionStatusFilterValues).default("ALL"),
  workflowId: z.string().trim().max(128).default(""),
});

export const executionIdInputSchema = z.object({
  id: z.string().trim().min(1).max(128),
});

export type ExecutionsListInput = z.infer<typeof executionsListInputSchema>;
