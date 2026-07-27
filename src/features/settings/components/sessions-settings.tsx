"use client";

import {
  LaptopIcon,
  LogOutIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { useState } from "react";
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
import { Dialog } from "@/components/ui/dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  useRevokeOtherSettingsSessions,
  useRevokeSettingsSession,
  useSuspenseSettings,
} from "../hooks/use-settings";
import { formatSettingsDate } from "../lib/presentation";

export const SessionsSettings = () => {
  const { data } = useSuspenseSettings();
  const revokeSession = useRevokeSettingsSession();
  const revokeOthers = useRevokeOtherSettingsSessions();
  const [sessionToRevoke, setSessionToRevoke] = useState<string | null>(null);
  const [revokeOthersOpen, setRevokeOthersOpen] = useState(false);

  const handleRevokeSession = async () => {
    if (!sessionToRevoke) return;

    try {
      await revokeSession.mutateAsync({ sessionId: sessionToRevoke });
      toast.success("Session revoked");
      setSessionToRevoke(null);
    } catch {
      toast.error("Unable to revoke that session");
    }
  };

  const handleRevokeOthers = async () => {
    try {
      const result = await revokeOthers.mutateAsync();
      toast.success(
        result.revokedCount === 1
          ? "1 other session signed out"
          : `${result.revokedCount} other sessions signed out`,
      );
      setRevokeOthersOpen(false);
    } catch {
      toast.error("Unable to sign out other sessions");
    }
  };

  return (
    <>
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Active sessions</CardTitle>
          <CardDescription>
            Review devices currently signed in to your Nexflow account.
          </CardDescription>
          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={data.otherSessionCount === 0 || revokeOthers.isPending}
              onClick={() => setRevokeOthersOpen(true)}
            >
              <LogOutIcon />
              Sign out all other sessions
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {!data.availability.sessions ? (
            <Alert>
              <ShieldAlertIcon />
              <AlertTitle>Session review requires a recent sign-in</AlertTitle>
              <AlertDescription>
                Better Auth could not safely list active sessions for this
                login. Sign out and sign back in, then return here to review or
                revoke devices.
              </AlertDescription>
            </Alert>
          ) : data.sessions.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <LaptopIcon />
                </EmptyMedia>
                <EmptyTitle>No active sessions</EmptyTitle>
                <EmptyDescription>
                  Better Auth did not return any active database sessions.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="divide-y rounded-lg border">
              {data.sessions.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                      {session.isCurrent ? (
                        <ShieldCheckIcon className="size-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <LaptopIcon className="size-5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{session.device}</p>
                        {session.isCurrent && (
                          <Badge
                            variant="outline"
                            className="border-emerald-300/60 bg-emerald-100 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200"
                          >
                            Current session
                          </Badge>
                        )}
                      </div>
                      <dl className="mt-1 grid gap-x-4 text-xs text-muted-foreground sm:grid-cols-2">
                        <div>
                          <dt className="sr-only">Created</dt>
                          <dd>
                            Created {formatSettingsDate(session.createdAt)}
                          </dd>
                        </div>
                        <div>
                          <dt className="sr-only">Last active</dt>
                          <dd>
                            Last active {formatSettingsDate(session.updatedAt)}
                          </dd>
                        </div>
                        <div>
                          <dt className="sr-only">Expires</dt>
                          <dd>
                            Expires {formatSettingsDate(session.expiresAt)}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                  {!session.isCurrent && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={revokeSession.isPending}
                      onClick={() => setSessionToRevoke(session.id)}
                    >
                      Revoke
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={sessionToRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setSessionToRevoke(null);
        }}
        title="Revoke this session?"
        description="That device will need to sign in again. Your current session will remain active."
        confirmLabel="Revoke session"
        variant="destructive"
        isLoading={revokeSession.isPending}
        onConfirm={handleRevokeSession}
      />

      <Dialog
        open={revokeOthersOpen}
        onOpenChange={setRevokeOthersOpen}
        title="Sign out all other sessions?"
        description={`${data.otherSessionCount} other ${
          data.otherSessionCount === 1 ? "session" : "sessions"
        } will be revoked. This device will stay signed in.`}
        confirmLabel="Sign out other sessions"
        variant="destructive"
        isLoading={revokeOthers.isPending}
        onConfirm={handleRevokeOthers}
      />
    </>
  );
};
