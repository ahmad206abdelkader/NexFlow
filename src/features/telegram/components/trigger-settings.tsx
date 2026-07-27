"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useReactFlow } from "@xyflow/react";
import {
  CheckIcon,
  ClipboardIcon,
  RefreshCwIcon,
  UnplugIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useTelegramCredentials } from "@/features/credentials/hooks/use-credentials";
import { useTRPC } from "@/trpc/client";
import {
  type TelegramTriggerNodeData,
  telegramTriggerNodeDataSchema,
} from "../schema";

type TelegramTriggerSettingsProps = {
  workflowId?: string;
  nodeId: string;
  data: TelegramTriggerNodeData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: TelegramTriggerNodeData) => Promise<void>;
  executionError?: string | null;
};

const CopyButton = ({ value }: { value: string }) => {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          toast.error("Could not copy webhook URL");
        }
      }}
    >
      {copied ? <CheckIcon /> : <ClipboardIcon />}
      {copied ? "Copied" : "Copy URL"}
    </Button>
  );
};

export const TelegramTriggerSettings = ({
  workflowId,
  nodeId,
  data,
  open,
  onOpenChange,
  onSave,
  executionError,
}: TelegramTriggerSettingsProps) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { getNodes, updateNodeData } = useReactFlow();
  const credentials = useTelegramCredentials(open);
  const [draft, setDraft] = useState<TelegramTriggerNodeData>(data);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const identity = { workflowId: workflowId ?? "", triggerNodeId: nodeId };
  const configuration = useQuery({
    ...trpc.telegramWebhooks.get.queryOptions(identity),
    enabled: open && Boolean(workflowId),
    retry: false,
  });

  useEffect(() => {
    if (open) {
      setDraft({
        variableName: data.variableName || "telegram",
        credentialId: data.credentialId ?? null,
      });
      setValidationError(null);
    }
  }, [data, open]);

  const setConfiguration = (value: NonNullable<typeof configuration.data>) => {
    queryClient.setQueryData(
      trpc.telegramWebhooks.get.queryKey(identity),
      value,
    );
  };
  const connect = useMutation(
    trpc.telegramWebhooks.connect.mutationOptions({
      onSuccess: (value) => {
        setConfiguration(value);
        toast.success("Telegram webhook connected");
      },
      onError: (error) => toast.error(error.message),
    }),
  );
  const updateWebhook = useMutation(
    trpc.telegramWebhooks.update.mutationOptions({
      onSuccess: (value) => {
        setConfiguration(value);
        toast.success("Telegram webhook updated");
      },
      onError: (error) => toast.error(error.message),
    }),
  );
  const refreshStatus = useMutation(
    trpc.telegramWebhooks.refreshStatus.mutationOptions({
      onSuccess: setConfiguration,
      onError: (error) => toast.error(error.message),
    }),
  );
  const disconnect = useMutation(
    trpc.telegramWebhooks.disconnect.mutationOptions({
      onSuccess: (value) => {
        setConfiguration(value);
        toast.success("Telegram webhook disconnected");
      },
      onError: (error) => toast.error(error.message),
    }),
  );

  const handleSave = async () => {
    const parsed = telegramTriggerNodeDataSchema.safeParse(draft);
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? "Trigger settings are invalid.",
      );
      return;
    }
    const duplicate = getNodes().some(
      (node) =>
        node.id !== nodeId &&
        typeof node.data?.variableName === "string" &&
        node.data.variableName.trim() === parsed.data.variableName,
    );
    if (duplicate) {
      setValidationError("Variable Name must be unique in this workflow.");
      return;
    }

    setIsSaving(true);
    try {
      await onSave?.(parsed.data);
      updateNodeData(nodeId, parsed.data, { replace: true });
      onOpenChange(false);
    } catch (error) {
      setValidationError(
        error instanceof Error ? error.message : "Settings could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const webhookInput = draft.credentialId
    ? { ...identity, credentialId: draft.credentialId }
    : null;
  const status = configuration.data;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-xl">
        <SheetHeader className="border-b px-6 py-5 text-center">
          <SheetTitle>Telegram Trigger</SheetTitle>
          <SheetDescription>
            Start the workflow when your Telegram bot receives a text message.
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
          {(executionError || validationError) && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {validationError ?? executionError}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-variable`}>Variable Name</Label>
            <Input
              id={`${nodeId}-variable`}
              value={draft.variableName}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  variableName: event.target.value,
                }))
              }
            />
            <p className="text-xs text-muted-foreground">
              Incoming text:{" "}
              <span className="font-mono">{`{{${draft.variableName || "telegram"}.message.text}}`}</span>
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-credential`}>Telegram Credential</Label>
            <Select
              value={draft.credentialId ?? ""}
              onValueChange={(credentialId) =>
                setDraft((current) => ({ ...current, credentialId }))
              }
            >
              <SelectTrigger id={`${nodeId}-credential`} className="w-full">
                <SelectValue placeholder="Select a Telegram bot" />
              </SelectTrigger>
              <SelectContent>
                {credentials.data?.items.map((credential) => (
                  <SelectItem key={credential.id} value={credential.id}>
                    {credential.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="link"
              size="sm"
              className="self-start px-0"
              asChild
            >
              <Link href="/credentials">Manage credentials</Link>
            </Button>
          </div>

          <section className="flex flex-col gap-3 border-t pt-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-medium">Webhook</h3>
                <p className="text-xs text-muted-foreground">
                  {status?.connected ? "Connected" : "Disconnected"}
                  {status?.bot?.username ? ` · @${status.bot.username}` : ""}
                </p>
              </div>
              <span
                className={`size-2 rounded-full ${
                  status?.connected ? "bg-emerald-500" : "bg-muted-foreground"
                }`}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${nodeId}-webhook-url`}>Webhook URL</Label>
              <Input
                id={`${nodeId}-webhook-url`}
                value={status?.webhookUrl ?? "Connect webhook to generate URL"}
                readOnly
              />
              {status?.webhookUrl && <CopyButton value={status.webhookUrl} />}
            </div>
            {status && (
              <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                <p>Pending updates: {status.pendingUpdateCount}</p>
                <p>
                  Last received:{" "}
                  {status.lastReceivedAt
                    ? new Date(status.lastReceivedAt).toISOString()
                    : "Never"}
                </p>
                {status.lastErrorMessage && (
                  <p role="alert" className="sm:col-span-2">
                    Last Telegram error: {status.lastErrorMessage}
                  </p>
                )}
              </div>
            )}
            {!status ? (
              <Button
                type="button"
                variant="outline"
                disabled={!workflowId || !webhookInput || connect.isPending}
                onClick={() => webhookInput && connect.mutate(webhookInput)}
              >
                Connect Webhook
              </Button>
            ) : (
              <div className="grid gap-2 sm:grid-cols-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!webhookInput || updateWebhook.isPending}
                  onClick={() =>
                    webhookInput && updateWebhook.mutate(webhookInput)
                  }
                >
                  Update Webhook
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={refreshStatus.isPending}
                  onClick={() => refreshStatus.mutate(identity)}
                >
                  <RefreshCwIcon />
                  Refresh Status
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!status.connected || disconnect.isPending}
                  onClick={() => disconnect.mutate(identity)}
                >
                  <UnplugIcon />
                  Disconnect
                </Button>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Save this trigger before connecting. Quick Tunnel hostnames are
              temporary; press Update Webhook whenever the public URL changes.
            </p>
          </section>

          <section className="flex flex-col gap-2 border-t pt-5">
            <h3 className="font-medium">Setup instructions</h3>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              <li>Create a bot with @BotFather.</li>
              <li>Save its Bot Token as a Telegram Bot credential.</li>
              <li>Select that credential here.</li>
              <li>Save the workflow.</li>
              <li>Press Connect Webhook.</li>
            </ol>
          </section>
        </div>
        <SheetFooter className="border-t bg-background px-6 py-4">
          <Button
            type="button"
            className="w-full"
            disabled={isSaving}
            onClick={() => void handleSave()}
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};
