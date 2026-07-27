import type { inferInput } from "@trpc/tanstack-react-query";
import { getQueryClient, trpc } from "@/trpc/server";

type ListInput = inferInput<typeof trpc.credentials.getMany>;

export const prefetchCredentials = (input: ListInput) =>
  getQueryClient().prefetchQuery(trpc.credentials.getMany.queryOptions(input));

export const prefetchCredential = (id: string) =>
  getQueryClient().prefetchQuery(trpc.credentials.getOne.queryOptions({ id }));
