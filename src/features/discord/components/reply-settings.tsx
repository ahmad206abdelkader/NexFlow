"use client";

import { useReactFlow } from "@xyflow/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  type SendDiscordReplyNodeData,
  sendDiscordReplyNodeDataSchema,
} from "../schema";

type Props = {
  nodeId: string;
  data: SendDiscordReplyNodeData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: SendDiscordReplyNodeData) => Promise<void>;
  executionError?: string | null;
};

const createDraft = (
  data: Partial<SendDiscordReplyNodeData>,
): SendDiscordReplyNodeData => ({
  variableName: data.variableName ?? "discordReply",
  text: data.text ?? "{{aiText.text}}",
});

export const SendDiscordReplySettings = ({
  nodeId,
  data,
  open,
  onOpenChange,
  onSave,
  executionError,
}: Props) => {
  const { getNodes, updateNodeData } = useReactFlow();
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
    const parsed = sendDiscordReplyNodeDataSchema.safeParse(draft);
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
          <SheetTitle>Send Discord Reply</SheetTitle>
          <SheetDescription>
            Replace the deferred slash-command response with workflow output.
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
            <Label htmlFor={`${nodeId}-reply`}>Reply</Label>
            <Textarea
              id={`${nodeId}-reply`}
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
              Supports workflow templates such as{" "}
              <span className="font-mono">{"{{aiText.text}}"}</span>.
            </p>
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
