import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import {
  Settings,
  SettingsError,
  SettingsLoading,
} from "@/features/settings/components/settings";
import { prepareSettingsPage } from "@/features/settings/server/page-access";
import { prefetchSettings } from "@/features/settings/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import { HydrateClient } from "@/trpc/server";

const Page = async () => {
  await prepareSettingsPage({ requireAuth, prefetchSettings });

  return (
    <HydrateClient>
      <ErrorBoundary fallback={<SettingsError />}>
        <Suspense fallback={<SettingsLoading />}>
          <Settings />
        </Suspense>
      </ErrorBoundary>
    </HydrateClient>
  );
};

export default Page;
