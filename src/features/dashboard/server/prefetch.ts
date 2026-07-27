import { getQueryClient, trpc } from "@/trpc/server";

export const prefetchDashboard = () =>
  getQueryClient().prefetchQuery(trpc.dashboard.getOverview.queryOptions());
