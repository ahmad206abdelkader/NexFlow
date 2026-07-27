import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { CredentialDetail } from "@/features/credentials/components/credential-detail";
import {
  CredentialsError,
  CredentialsLoading,
} from "@/features/credentials/components/credentials";
import { prefetchCredential } from "@/features/credentials/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import { caller, HydrateClient } from "@/trpc/server";

interface PageProps {
  params: Promise<{
    credentialId: string;
  }>;
}

const page = async ({ params }: PageProps) => {
  await requireAuth();
  const { credentialId } = await params;
  try {
    await caller.credentials.getOne({ id: credentialId });
  } catch {
    notFound();
  }
  await prefetchCredential(credentialId);

  return (
    <HydrateClient>
      <ErrorBoundary fallback={<CredentialsError />}>
        <Suspense fallback={<CredentialsLoading />}>
          <CredentialDetail id={credentialId} />
        </Suspense>
      </ErrorBoundary>
    </HydrateClient>
  );
};

export default page;
