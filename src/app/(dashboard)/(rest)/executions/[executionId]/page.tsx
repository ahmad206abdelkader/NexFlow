import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ExecutionDetail } from "@/features/executions/history/components/execution-detail";
import {
  ExecutionsError,
  ExecutionsLoading,
} from "@/features/executions/history/components/executions";
import { prefetchExecution } from "@/features/executions/history/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import { caller, HydrateClient } from "@/trpc/server";

interface PageProps {
  params: Promise<{
    executionId: string;
  }>;
}

const page = async ({ params }: PageProps) => {
  await requireAuth();
  const { executionId } = await params;
  try {
    await caller.executions.getOne({ id: executionId });
  } catch {
    notFound();
  }
  await prefetchExecution(executionId);

  return (
    <HydrateClient>
      <ErrorBoundary fallback={<ExecutionsError />}>
        <Suspense fallback={<ExecutionsLoading />}>
          <ExecutionDetail id={executionId} />
        </Suspense>
      </ErrorBoundary>
    </HydrateClient>
  );
};

export default page;
