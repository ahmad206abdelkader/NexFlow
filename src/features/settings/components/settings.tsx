"use client";

import {
  CircleUserRoundIcon,
  MonitorSmartphoneIcon,
  RefreshCwIcon,
  ShieldIcon,
  UserRoundIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSuspenseSettings } from "../hooks/use-settings";
import { useSettingsParams } from "../hooks/use-settings-params";
import type { SettingsTab } from "../params";
import { AccountSettings } from "./account-settings";
import { ProfileSettings } from "./profile-settings";
import { SecuritySettings } from "./security-settings";
import { SessionsSettings } from "./sessions-settings";

const settingsTabs = [
  { value: "profile", label: "Profile", icon: UserRoundIcon },
  { value: "security", label: "Security", icon: ShieldIcon },
  {
    value: "sessions",
    label: "Sessions",
    icon: MonitorSmartphoneIcon,
  },
  { value: "account", label: "Account", icon: CircleUserRoundIcon },
] as const;

export const Settings = () => {
  useSuspenseSettings();
  const [params, setParams] = useSettingsParams();

  return (
    <div className="h-full p-4 md:px-10 md:py-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
        <header>
          <h1 className="text-lg font-semibold md:text-xl">Settings</h1>
          <p className="text-xs text-muted-foreground md:text-sm">
            Manage your profile, security, sessions, and account.
          </p>
        </header>

        <Tabs
          value={params.tab}
          onValueChange={(tab) => void setParams({ tab: tab as SettingsTab })}
          className="gap-6"
        >
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-4 lg:w-fit">
            {settingsTabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="min-h-9"
              >
                <tab.icon />
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="w-full max-w-4xl">
            <TabsContent value="profile">
              <ProfileSettings />
            </TabsContent>
            <TabsContent value="security">
              <SecuritySettings />
            </TabsContent>
            <TabsContent value="sessions">
              <SessionsSettings />
            </TabsContent>
            <TabsContent value="account">
              <AccountSettings />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};

export const SettingsLoading = () => (
  <div className="h-full p-4 md:px-10 md:py-6">
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <div className="space-y-2">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid w-full max-w-xl grid-cols-2 gap-2 sm:grid-cols-4">
        {["profile", "security", "sessions", "account"].map((tab) => (
          <Skeleton key={tab} className="h-9" />
        ))}
      </div>
      <div className="w-full max-w-4xl space-y-4">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
    </div>
  </div>
);

export const SettingsError = () => (
  <div className="flex h-full min-h-80 flex-col items-center justify-center gap-4 p-6 text-center">
    <CircleUserRoundIcon className="size-8 text-destructive" />
    <div>
      <h2 className="font-semibold">Unable to load Settings</h2>
      <p className="text-sm text-muted-foreground">
        Your account information could not be loaded safely.
      </p>
    </div>
    <Button
      type="button"
      variant="outline"
      onClick={() => window.location.reload()}
    >
      <RefreshCwIcon />
      Retry
    </Button>
  </div>
);
