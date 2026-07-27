"use client";

import { useReactFlow } from "@xyflow/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Textarea } from "@/components/ui/textarea";
import { useTelegramCredentials } from "@/features/credentials/hooks/use-credentials";
import {
  type SendTelegramMessageNodeData,
  sendTelegramMessageNodeDataSchema,
} from "../schema";

type Props = {
  nodeId: string;
  data: SendTelegramMessageNodeData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: SendTelegramMessageNodeData) => Promise<void>;
  executionError?: string | null;
};

const createDraft = (
  data: Partial<SendTelegramMessageNodeData>,
): SendTelegramMessageNodeData => ({
  variableName: data.variableName ?? "telegramMessage",
  credentialId: data.credentialId ?? null,
  chatId: data.chatId ?? "{{telegram.message.chat.id}}",
  text: data.text ?? "{{ai.text}}",
  disableNotification: data.disableNotification ?? false,
});

export const SendTelegramMessageSettings = ({
  nodeId,
  data,
  open,
  onOpenChange,
  onSave,
  executionError,
}: Props) => {
  const { getNodes, updateNodeData } = useReactFlow();
  const credentials = useTelegramCredentials(open);
  const [draft, setDraft] = useState(() => createDraft(data));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(createDraft(data));
      setValidationError(null);
    }
  }, [data, open]);

  const handleSave = async () => {
    const parsed = sendTelegramMessageNodeDataSchema.safeParse(draft);
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ?? "Settings are invalid.",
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b px-6 py-5 text-center">
          <SheetTitle>Send Telegram Message</SheetTitle>
          <SheetDescription>
            Send plain text using an owned Telegram bot credential.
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
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-chat-id`}>Chat ID</Label>
            <Input
              id={`${nodeId}-chat-id`}
              value={draft.chatId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  chatId: event.target.value,
                }))
              }
            />
            <p className="text-xs text-muted-foreground">
              Supports workflow templates such as{" "}
              <span className="font-mono">
                {"{{telegram.message.chat.id}}"}
              </span>
              .
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-message`}>Message</Label>
            <Textarea
              id={`${nodeId}-message`}
              className="min-h-40 resize-y"
              value={draft.text}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  text: event.target.value,
                }))
              }
            />
            <p className="text-xs text-muted-foreground">
              Long plain-text messages are split and sent in order.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Checkbox
              id={`${nodeId}-disable-notification`}
              checked={draft.disableNotification}
              onCheckedChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  disableNotification: checked === true,
                }))
              }
            />
            <Label htmlFor={`${nodeId}-disable-notification`}>
              Disable Notification
            </Label>
          </div>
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
