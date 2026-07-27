"use client";

import {
  useIsFetching,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";
import { useExecutionsParams } from "./use-executions-params";

export const useSuspenseExecutions = () => {
  const trpc = useTRPC();
  const [params] = useExecutionsParams();
  return useSuspenseQuery(trpc.executions.getMany.queryOptions(params));
};

export const useSuspenseExecution = (id: string) => {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.executions.getOne.queryOptions({ id }));
};

export const useSuspenseExecutionWorkflowOptions = () => {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.executions.getWorkflowOptions.queryOptions());
};

export const useRefreshExecutions = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const isRefreshing =
    useIsFetching({
      queryKey: trpc.executions.getMany.queryKey(),
    }) > 0;

  return {
    refresh: () =>
      queryClient.invalidateQueries(trpc.executions.getMany.queryFilter()),
    isRefreshing,
  };
};
