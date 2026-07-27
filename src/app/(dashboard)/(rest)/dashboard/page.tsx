import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import {
  Dashboard,
  DashboardError,
  DashboardLoading,
} from "@/features/dashboard/components/dashboard";
import { prefetchDashboard } from "@/features/dashboard/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import { HydrateClient } from "@/trpc/server";

const Page = async () => {
  await requireAuth();
  await prefetchDashboard();

  return (
    <HydrateClient>
      <ErrorBoundary fallback={<DashboardError />}>
        <Suspense fallback={<DashboardLoading />}>
          <Dashboard />
        </Suspense>
      </ErrorBoundary>
    </HydrateClient>
  );
};

export default Page;
