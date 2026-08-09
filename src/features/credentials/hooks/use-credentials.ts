"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { CredentialProvider } from "@/generated/prisma";
import { useTRPC } from "@/trpc/client";
import { useCredentialsParams } from "./use-credentials-params";

export const useSuspenseCredentials = () => {
  const trpc = useTRPC();
  const [params] = useCredentialsParams();
  return useSuspenseQuery(trpc.credentials.getMany.queryOptions(params));
};

export const useSuspenseCredential = (id: string) => {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.credentials.getOne.queryOptions({ id }));
};

export const useGeminiCredentials = (enabled = true) => {
  const trpc = useTRPC();
  return useQuery({
    ...trpc.credentials.getMany.queryOptions({
      page: 1,
      pageSize: 100,
      search: "",
      provider: CredentialProvider.GEMINI,
    }),
    enabled,
  });
};

export const useTelegramCredentials = (enabled = true) => {
  const trpc = useTRPC();
  return useQuery({
    ...trpc.credentials.getMany.queryOptions({
      page: 1,
      pageSize: 100,
      search: "",
      provider: CredentialProvider.TELEGRAM_BOT,
    }),
    enabled,
  });
};

export const useDiscordCredentials = (enabled = true) => {
  const trpc = useTRPC();
  return useQuery({
    ...trpc.credentials.getMany.queryOptions({
      page: 1,
      pageSize: 100,
      search: "",
      provider: CredentialProvider.DISCORD_APP,
    }),
    enabled,
  });
};

export const useCreateCredential = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  return useMutation(
    trpc.credentials.create.mutationOptions({
      gcTime: 0,
      onSuccess: (credential) => {
        toast.success(`Credential "${credential.name}" created`);
        queryClient.invalidateQueries(trpc.credentials.getMany.queryFilter());
      },
      onError: (error) => toast.error(error.message),
    }),
  );
};

export const useUpdateCredential = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  return useMutation(
    trpc.credentials.update.mutationOptions({
      gcTime: 0,
      onSuccess: (credential) => {
        toast.success(`Credential "${credential.name}" updated`);
        queryClient.invalidateQueries(trpc.credentials.getMany.queryFilter());
        queryClient.setQueryData(
          trpc.credentials.getOne.queryKey({ id: credential.id }),
          credential,
        );
      },
      onError: (error) => toast.error(error.message),
    }),
  );
};

export const useDeleteCredential = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  return useMutation(
    trpc.credentials.delete.mutationOptions({
      onSuccess: (credential) => {
        toast.success(`Credential "${credential.name}" deleted`);
        queryClient.invalidateQueries(trpc.credentials.getMany.queryFilter());
        queryClient.removeQueries(
          trpc.credentials.getOne.queryFilter({ id: credential.id }),
        );
      },
      onError: (error) => toast.error(error.message),
    }),
  );
};
