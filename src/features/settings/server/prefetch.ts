import { getQueryClient, trpc } from "@/trpc/server";

export const prefetchSettings = () =>
  getQueryClient().prefetchQuery(trpc.settings.getOverview.queryOptions());
