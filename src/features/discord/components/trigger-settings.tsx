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
import { useDiscordCredentials } from "@/features/credentials/hooks/use-credentials";
import {
  type DiscordTriggerNodeData,
  discordTriggerNodeDataSchema,
} from "../schema";

type Props = {
  nodeId: string;
  data: DiscordTriggerNodeData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: DiscordTriggerNodeData) => Promise<void>;
  executionError?: string | null;
};

const createDraft = (
  data: Partial<DiscordTriggerNodeData>,
): DiscordTriggerNodeData => ({
  variableName: data.variableName ?? "discord",
  credentialId: data.credentialId ?? null,
  commandName: data.commandName ?? "ask",
  ephemeral: data.ephemeral ?? false,
});

export const DiscordTriggerSettings = ({
  nodeId,
  data,
  open,
  onOpenChange,
  onSave,
  executionError,
}: Props) => {
  const { getNodes, updateNodeData } = useReactFlow();
  const credentials = useDiscordCredentials(open);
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
    const parsed = discordTriggerNodeDataSchema.safeParse(draft);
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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b px-6 py-5 text-center">
          <SheetTitle>Discord Trigger</SheetTitle>
          <SheetDescription>
            Start the workflow from a Discord HTTP slash command.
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
              Message option:{" "}
              <span className="font-mono">{`{{${draft.variableName || "discord"}.command.options.message}}`}</span>
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-credential`}>Discord Credential</Label>
            <Select
              value={draft.credentialId ?? ""}
              onValueChange={(credentialId) =>
                setDraft((current) => ({ ...current, credentialId }))
              }
            >
              <SelectTrigger id={`${nodeId}-credential`} className="w-full">
                <SelectValue placeholder="Select a Discord app" />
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
            <Label htmlFor={`${nodeId}-command-name`}>Slash Command</Label>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">/</span>
              <Input
                id={`${nodeId}-command-name`}
                value={draft.commandName}
                maxLength={32}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    commandName: event.target.value,
                  }))
                }
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Checkbox
              id={`${nodeId}-ephemeral`}
              checked={draft.ephemeral}
              onCheckedChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  ephemeral: checked === true,
                }))
              }
            />
            <Label htmlFor={`${nodeId}-ephemeral`}>Private reply</Label>
          </div>
          <p className="rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            The HTTP Interactions endpoint will be connected in the next phase.
            This version does not use a bot token or Discord Gateway.
          </p>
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
