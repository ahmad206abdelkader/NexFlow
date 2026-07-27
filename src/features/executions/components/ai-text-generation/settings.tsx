"use client";

import { useReactFlow } from "@xyflow/react";
import Link from "next/link";
import { useEffect, useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { useGeminiCredentials } from "@/features/credentials/hooks/use-credentials";
import {
  type AiTextGenerationNodeData,
  aiTextGenerationNodeDataSchema,
  DEFAULT_GEMINI_TEXT_MODEL,
  GEMINI_TEXT_MODEL_LABELS,
  GEMINI_TEXT_MODELS,
  type GeminiTextModel,
} from "@/features/executions/ai-text-generation/schema";

interface AiTextGenerationSettingsProps {
  nodeId: string;
  data: AiTextGenerationNodeData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: (data: AiTextGenerationNodeData) => Promise<void>;
  executionError?: string | null;
}

const createDraft = (
  data: Partial<AiTextGenerationNodeData>,
): AiTextGenerationNodeData => ({
  credentialId: data.credentialId,
  variableName: data.variableName ?? "aiText",
  model: data.model ?? DEFAULT_GEMINI_TEXT_MODEL,
  prompt: data.prompt ?? "",
  systemPrompt: data.systemPrompt ?? "",
});

const FieldHelper = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs leading-5 text-muted-foreground">{children}</p>
);

export const AiTextGenerationSettings = ({
  nodeId,
  data,
  open,
  onOpenChange,
  onSave,
  executionError,
}: AiTextGenerationSettingsProps) => {
  const { updateNodeData } = useReactFlow();
  const credentials = useGeminiCredentials(open);
  const [draft, setDraft] = useState(() => createDraft(data));
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(createDraft(data));
      setValidationError(null);
      setSaveError(null);
    }
  }, [data, open]);

  const updateDraft = (updates: Partial<AiTextGenerationNodeData>) => {
    setValidationError(null);
    setSaveError(null);
    setDraft((current) => ({ ...current, ...updates }));
  };

  const handleSave = async () => {
    const parsed = aiTextGenerationNodeDataSchema.safeParse(draft);
    if (!parsed.success) {
      setValidationError(
        parsed.error.issues[0]?.message ??
          "AI Text Generation settings are invalid.",
      );
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      await onSave?.(parsed.data);
      updateNodeData(nodeId, parsed.data, { replace: true });
      onOpenChange(false);
    } catch (saveFailure) {
      setSaveError(
        saveFailure instanceof Error && saveFailure.message.trim()
          ? saveFailure.message
          : "The AI Text Generation settings could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const variableExample = draft.variableName.trim() || "aiText";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b px-6 py-5 text-center">
          <SheetTitle className="text-lg">AI Text Generation</SheetTitle>
          <SheetDescription className="mx-auto max-w-72 leading-5">
            Generate text powered by Google Gemini.
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
          {executionError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {executionError}
            </div>
          )}
          {validationError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {validationError}
            </div>
          )}
          {saveError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {saveError}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-credential`}>Credential</Label>
            <Select
              value={draft.credentialId ?? "__environment__"}
              onValueChange={(credentialId) =>
                updateDraft({
                  credentialId:
                    credentialId === "__environment__"
                      ? undefined
                      : credentialId,
                })
              }
            >
              <SelectTrigger id={`${nodeId}-credential`} className="w-full">
                <SelectValue placeholder="Select a Gemini credential" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__environment__">
                  Server environment key
                </SelectItem>
                {credentials.data?.items.map((credential) => (
                  <SelectItem key={credential.id} value={credential.id}>
                    {credential.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center justify-between gap-3">
              <FieldHelper>
                {credentials.isError
                  ? "Saved credentials could not be loaded."
                  : "Only the credential ID is saved with this node."}
              </FieldHelper>
              <Button type="button" variant="link" size="sm" asChild>
                <Link href="/credentials">Manage credentials</Link>
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-variable-name`}>Variable Name</Label>
            <Input
              id={`${nodeId}-variable-name`}
              value={draft.variableName}
              placeholder="aiText"
              onChange={(event) =>
                updateDraft({ variableName: event.target.value })
              }
            />
            <FieldHelper>
              Reference the generated text in later nodes as{" "}
              <span className="font-mono">{`{{${variableExample}.text}}`}</span>
              .
            </FieldHelper>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-model`}>Gemini Model</Label>
            <Select
              value={draft.model}
              onValueChange={(model) =>
                updateDraft({ model: model as GeminiTextModel })
              }
            >
              <SelectTrigger id={`${nodeId}-model`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GEMINI_TEXT_MODELS.map((model) => (
                  <SelectItem key={model} value={model}>
                    {GEMINI_TEXT_MODEL_LABELS[model]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldHelper>
              Google Gemini is the current execution provider.
            </FieldHelper>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-system-prompt`}>
              System Instructions
            </Label>
            <Textarea
              id={`${nodeId}-system-prompt`}
              value={draft.systemPrompt ?? ""}
              placeholder="You are a concise and helpful assistant."
              className="min-h-24 resize-y"
              onChange={(event) =>
                updateDraft({ systemPrompt: event.target.value })
              }
            />
            <FieldHelper>Optional guidance for the AI response.</FieldHelper>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${nodeId}-prompt`}>Prompt</Label>
            <Textarea
              id={`${nodeId}-prompt`}
              value={draft.prompt}
              placeholder="Summarize: {{source.data}}"
              className="min-h-40 resize-y"
              onChange={(event) => updateDraft({ prompt: event.target.value })}
            />
            <FieldHelper>
              Workflow variables using{" "}
              <span className="font-mono">{"{{...}}"}</span> are resolved before
              execution.
            </FieldHelper>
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
