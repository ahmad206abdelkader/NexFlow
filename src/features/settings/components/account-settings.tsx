"use client";

import {
  CalendarIcon,
  CheckIcon,
  ClipboardIcon,
  KeyRoundIcon,
  LinkIcon,
  ShieldAlertIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSuspenseSettings } from "../hooks/use-settings";
import { formatSettingsDate, shortenUserId } from "../lib/presentation";

export const AccountSettings = () => {
  const { data } = useSuspenseSettings();

  const copyUserId = async () => {
    try {
      await navigator.clipboard.writeText(data.user.id);
      toast.success("User ID copied");
    } catch {
      toast.error("Unable to copy the User ID");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Account information</CardTitle>
          <CardDescription>
            Safe identifiers and authentication methods for this account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="divide-y rounded-lg border">
            <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <dt className="text-sm font-medium">User ID</dt>
                <dd className="font-mono text-xs text-muted-foreground">
                  {shortenUserId(data.user.id)}
                </dd>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copyUserId}
              >
                <ClipboardIcon />
                Copy
              </Button>
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <dt className="text-sm font-medium">Created</dt>
                <dd className="text-xs text-muted-foreground">
                  {formatSettingsDate(data.user.createdAt)}
                </dd>
              </div>
              <CalendarIcon className="size-4 text-muted-foreground" />
            </div>
            <div className="flex items-center justify-between gap-4 p-4">
              <div>
                <dt className="text-sm font-medium">Email/password</dt>
                <dd className="text-xs text-muted-foreground">
                  {data.capabilities.passwordAuthentication
                    ? "Available"
                    : "Not connected"}
                </dd>
              </div>
              {data.capabilities.passwordAuthentication ? (
                <CheckIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <KeyRoundIcon className="size-4 text-muted-foreground" />
              )}
            </div>
          </dl>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Connected accounts</CardTitle>
          <CardDescription>
            Login methods reported by Better Auth. Provider secrets are never
            displayed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!data.availability.connectedAccounts ? (
            <Alert>
              <ShieldAlertIcon />
              <AlertTitle>Connected accounts unavailable</AlertTitle>
              <AlertDescription>
                Better Auth could not safely load connected login methods.
                Refresh the page or sign in again to retry.
              </AlertDescription>
            </Alert>
          ) : data.connectedAccounts.length === 0 ? (
            <Alert>
              <LinkIcon />
              <AlertTitle>No connected login methods</AlertTitle>
              <AlertDescription>
                Better Auth did not return a connected account.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="divide-y rounded-lg border">
              {data.connectedAccounts.map((account) => (
                <div
                  key={`${account.provider}-${new Date(
                    account.connectedAt,
                  ).toISOString()}`}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <div>
                    <p className="text-sm font-medium">{account.provider}</p>
                    <p className="text-xs text-muted-foreground">
                      Connected {formatSettingsDate(account.connectedAt)}
                    </p>
                  </div>
                  <Badge variant="secondary">Connected</Badge>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            Account linking and unlinking are read-only because no social
            providers are configured. Nexflow will never disconnect your only
            login method.
          </p>
        </CardContent>
      </Card>

      <Card className="border-destructive/40 shadow-none">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>
            Permanently delete your account and associated Nexflow data.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <Trash2Icon />
            <AlertTitle>Account deletion unavailable</AlertTitle>
            <AlertDescription>
              Better Auth account deletion is disabled. A verified deletion flow
              must be configured and operationally reviewed before this
              destructive action can be offered.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Alert>
        <ShieldAlertIcon />
        <AlertTitle>Provider management is read-only</AlertTitle>
        <AlertDescription>
          Access tokens, refresh tokens, password hashes, and internal account
          identifiers are never returned by Settings.
        </AlertDescription>
      </Alert>
    </div>
  );
};
