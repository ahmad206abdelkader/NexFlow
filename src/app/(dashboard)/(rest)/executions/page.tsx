import type { SearchParams } from "nuqs/server";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import {
  ExecutionsContainer,
  ExecutionsError,
  ExecutionsLoading,
} from "@/features/executions/history/components/executions";
import { executionsParamsLoader } from "@/features/executions/history/server/params-loader";
import {
  prefetchExecutions,
  prefetchExecutionWorkflowOptions,
} from "@/features/executions/history/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import { HydrateClient } from "@/trpc/server";

type Props = { searchParams: Promise<SearchParams> };

const page = async ({ searchParams }: Props) => {
  await requireAuth();
  const params = await executionsParamsLoader(searchParams);
  await Promise.all([
    prefetchExecutions(params),
    prefetchExecutionWorkflowOptions(),
  ]);

  return (
    <HydrateClient>
      <ErrorBoundary fallback={<ExecutionsError />}>
        <Suspense fallback={<ExecutionsLoading />}>
          <ExecutionsContainer />
        </Suspense>
      </ErrorBoundary>
    </HydrateClient>
  );
};

export default page;
