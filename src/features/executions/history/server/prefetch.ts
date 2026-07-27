import type { inferInput } from "@trpc/tanstack-react-query";
import { getQueryClient, trpc } from "@/trpc/server";

type ListInput = inferInput<typeof trpc.executions.getMany>;

export const prefetchExecutions = (input: ListInput) =>
  getQueryClient().prefetchQuery(trpc.executions.getMany.queryOptions(input));

export const prefetchExecution = (id: string) =>
  getQueryClient().prefetchQuery(trpc.executions.getOne.queryOptions({ id }));

export const prefetchExecutionWorkflowOptions = () =>
  getQueryClient().prefetchQuery(
    trpc.executions.getWorkflowOptions.queryOptions(),
  );
