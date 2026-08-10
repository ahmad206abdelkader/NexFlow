"use client";

import {
  ArrowRightIcon,
  BotIcon,
  FileInputIcon,
  Loader2Icon,
  MessageCircleIcon,
  ReplyIcon,
  SendIcon,
  SparklesIcon,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NodeType } from "@/generated/prisma";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import { cn } from "@/lib/utils";
import { useCreateWorkflowFromTemplate } from "../hooks/use-templates";
import { workflowTemplates } from "../templates";
import type {
  TemplateIntegration,
  WorkflowTemplate,
  WorkflowTemplateNode,
} from "../types";

const integrationLabels: Record<TemplateIntegration, string> = {
  discord: "Discord",
  gemini: "Gemini",
  "google-forms": "Google Forms",
  telegram: "Telegram",
};

const IntegrationIcon = ({
  integration,
  className,
}: {
  integration: TemplateIntegration;
  className?: string;
}) => {
  if (integration === "google-forms") {
    return (
      <Image
        src="/logos/google-forms.svg"
        alt=""
        aria-hidden="true"
        width={20}
        height={20}
        className={cn("size-5 object-contain", className)}
      />
    );
  }

  const Icon =
    integration === "discord"
      ? MessageCircleIcon
      : integration === "telegram"
        ? BotIcon
        : SparklesIcon;
  return <Icon aria-hidden="true" className={cn("size-5", className)} />;
};

const nodePresentation = (node: WorkflowTemplateNode) => {
  if (node.type === NodeType.DISCORD_TRIGGER) {
    return { label: "Discord", icon: MessageCircleIcon };
  }
  if (node.type === NodeType.SEND_DISCORD_REPLY) {
    return { label: "Discord Reply", icon: ReplyIcon };
  }
  if (node.type === NodeType.TELEGRAM_TRIGGER) {
    return { label: "Telegram", icon: BotIcon };
  }
  if (node.type === NodeType.SEND_TELEGRAM_MESSAGE) {
    return { label: "Telegram Message", icon: SendIcon };
  }
  if (node.type === NodeType.googleFormsTrigger) {
    return { label: "Google Forms", icon: FileInputIcon };
  }
  return { label: "Gemini", icon: SparklesIcon };
};

const TemplateCard = ({
  template,
  isCreating,
  isDisabled,
  onUse,
}: {
  template: WorkflowTemplate;
  isCreating: boolean;
  isDisabled: boolean;
  onUse: () => void;
}) => (
  <Card className="h-full gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md">
    <CardHeader className="gap-4 border-b bg-muted/30 px-5 py-5 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div
          className="flex -space-x-2"
          role="img"
          aria-label={template.integrations
            .map((integration) => integrationLabels[integration])
            .join(" and ")}
        >
          {template.integrations.map((integration) => (
            <div
              key={integration}
              className="flex size-9 items-center justify-center rounded-lg border bg-background text-primary shadow-xs"
              title={integrationLabels[integration]}
            >
              <IntegrationIcon integration={integration} />
            </div>
          ))}
        </div>
        <Badge variant="secondary">{template.difficulty}</Badge>
      </div>
      <div className="space-y-2">
        <CardTitle className="text-lg leading-6">{template.name}</CardTitle>
        <CardDescription className="min-h-10 leading-5">
          {template.description}
        </CardDescription>
      </div>
    </CardHeader>

    <CardContent className="flex flex-1 flex-col gap-3 px-5 py-5 sm:px-6">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Workflow
      </p>
      <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-1">
        {template.nodes.map((node, index) => {
          const presentation = nodePresentation(node);
          const Icon = presentation.icon;
          return (
            <div key={node.key} className="contents">
              {index > 0 && (
                <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground" />
              )}
              <div className="flex shrink-0 items-center gap-2 rounded-md border bg-background px-2.5 py-2 text-xs font-medium shadow-xs">
                <Icon className="size-4 text-primary" />
                <span>{presentation.label}</span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        {template.metadata.summary}
      </p>
    </CardContent>

    <CardFooter className="border-t px-5 py-4 sm:px-6">
      <Button
        type="button"
        className="w-full"
        disabled={isDisabled}
        onClick={onUse}
      >
        {isCreating ? (
          <>
            <Loader2Icon className="animate-spin" />
            Creating workflow...
          </>
        ) : (
          <>
            Use Template
            <ArrowRightIcon />
          </>
        )}
      </Button>
    </CardFooter>
  </Card>
);

export const TemplatesPage = () => {
  const router = useRouter();
  const createWorkflow = useCreateWorkflowFromTemplate();
  const { handleError, modal } = useUpgradeModal();
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);

  const handleUseTemplate = (templateId: string) => {
    setActiveTemplateId(templateId);
    createWorkflow.mutate(
      { templateId },
      {
        onSuccess: (workflow) => {
          router.push(`/workflows/${workflow.id}`);
        },
        onError: (error) => {
          setActiveTemplateId(null);
          handleError(error);
        },
      },
    );
  };

  return (
    <div className="h-full p-4 md:px-10 md:py-8">
      {modal}
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
        <div className="max-w-2xl space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <SparklesIcon className="size-4" />
            Workflow templates
          </div>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Start with a proven workflow
          </h1>
          <p className="text-sm leading-6 text-muted-foreground md:text-base">
            Create a ready-to-configure workflow, then connect your own
            credentials and tailor it to your needs.
          </p>
        </div>

        {workflowTemplates.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {workflowTemplates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                isCreating={
                  createWorkflow.isPending && activeTemplateId === template.id
                }
                isDisabled={createWorkflow.isPending}
                onUse={() => handleUseTemplate(template.id)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed bg-card px-6 py-16 text-center">
            <h2 className="font-medium">No templates available</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Check back soon for new workflow templates.
            </p>
          </div>
        )}

        {createWorkflow.isError && (
          <div
            role="alert"
            className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            The workflow could not be created. {createWorkflow.error.message}
          </div>
        )}
      </div>
    </div>
  );
};
