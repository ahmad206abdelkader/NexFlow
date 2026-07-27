"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { useTRPC } from "@/trpc/client";

export const useSuspenseDashboard = () => {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.dashboard.getOverview.queryOptions());
};
