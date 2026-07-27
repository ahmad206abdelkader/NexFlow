"use client";

import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export const useSuspenseSettings = () => {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.settings.getOverview.queryOptions());
};

export const useRevokeSettingsSession = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  return useMutation(
    trpc.settings.revokeSession.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries(trpc.settings.getOverview.queryFilter()),
    }),
  );
};

export const useRevokeOtherSettingsSessions = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  return useMutation(
    trpc.settings.revokeOtherSessions.mutationOptions({
      onSuccess: () =>
        queryClient.invalidateQueries(trpc.settings.getOverview.queryFilter()),
    }),
  );
};
