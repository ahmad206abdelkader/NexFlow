"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useTRPC } from "@/trpc/client";

export const useCreateWorkflowFromTemplate = () => {
  const queryClient = useQueryClient();
  const trpc = useTRPC();

  return useMutation(
    trpc.templates.createWorkflow.mutationOptions({
      onSuccess: (workflow) => {
        toast.success(`Workflow "${workflow.name}" created`);
        queryClient.invalidateQueries(trpc.workflows.getMany.queryFilter({}));
      },
      onError: (error) => {
        toast.error(`Failed to use template: ${error.message}`);
      },
    }),
  );
};
