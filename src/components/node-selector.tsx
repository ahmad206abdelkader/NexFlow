"use client";

import { createId } from "@paralleldrive/cuid2";
import { useReactFlow } from "@xyflow/react";
import {
  AtomIcon,
  BotIcon,
  BrainCircuitIcon,
  GlobeIcon,
  MessageCircleIcon,
  MousePointerIcon,
  ReplyIcon,
  SendIcon,
  SparklesIcon,
} from "lucide-react";
import Image from "next/image";
import { useCallback } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { defaultNodeData, isTriggerNodeType } from "@/config/node-types";
import { NodeType } from "@/generated/prisma";
import { Separator } from "./ui/separator";

export type NodeTypeOption = {
  type: NodeType;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }> | string;
};

type FutureNodeOption = Omit<NodeTypeOption, "type"> & {
  id: string;
  badge: "Coming Soon";
};

type NodeSelectorOption = NodeTypeOption | FutureNodeOption;
const triggerNodes: NodeTypeOption[] = [
  {
    type: NodeType.DISCORD_TRIGGER,
    label: "Discord Trigger",
    description: "Start the workflow from a Discord slash command",
    icon: MessageCircleIcon,
  },
  {
    type: NodeType.TELEGRAM_TRIGGER,
    label: "Telegram Trigger",
    description:
      "Start the workflow when the Telegram bot receives a text message",
    icon: BotIcon,
  },
  {
    type: NodeType.MANUAL_TRIGGER,
    label: "Trigger manually",
    description:
      "Runs the flow on clicking a button. Good for getting starting quickly",
    icon: MousePointerIcon,
  },
  {
    type: NodeType.googleFormsTrigger,
    label: "Google Form",
    description: "Runs the flow when a Google Form is submitted",
    icon: "/logos/google-forms.svg",
  },
];

const executionNodes: NodeSelectorOption[] = [
  {
    type: NodeType.SEND_DISCORD_REPLY,
    label: "Send Discord Reply",
    description: "Reply to the Discord interaction that started the workflow",
    icon: ReplyIcon,
  },
  {
    type: NodeType.SEND_TELEGRAM_MESSAGE,
    label: "Send Telegram Message",
    description: "Send a text message using a Telegram bot",
    icon: SendIcon,
  },
  {
    type: NodeType.AI_TEXT_GENERATION,
    label: "AI Text Generation",
    description: "Generate a text response using AI",
    icon: SparklesIcon,
  },
  {
    id: "openai-text-generation",
    label: "OpenAI Text Generation",
    description: "Generate text using OpenAI models — planned integration.",
    icon: AtomIcon,
    badge: "Coming Soon",
  },
  {
    id: "claude-text-generation",
    label: "Claude Text Generation",
    description: "Generate text using Anthropic Claude — planned integration.",
    icon: BrainCircuitIcon,
    badge: "Coming Soon",
  },
  {
    type: NodeType.HTTP_REQUIST,
    label: "HTTP Request",
    description: "Makes an HTTP request",
    icon: GlobeIcon,
  },
];

interface NodeSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

function NodeOption({
  option,
  onSelect,
}: {
  option: NodeSelectorOption;
  onSelect: (option: NodeTypeOption) => void;
}) {
  const Icon = option.icon;
  const isFutureNode = "id" in option;

  return (
    <button
      type="button"
      className="h-auto w-full cursor-pointer border-l-2 border-transparent px-4 py-5 text-left hover:border-l-primary disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-l-transparent"
      disabled={isFutureNode}
      onClick={() => {
        if (!isFutureNode) {
          onSelect(option);
        }
      }}
    >
      <span className="flex w-full items-center gap-6 overflow-hidden">
        {typeof Icon === "string" ? (
          <Image
            src={Icon}
            alt=""
            aria-hidden="true"
            width={20}
            height={20}
            className="size-5 rounded-sm object-contain"
          />
        ) : (
          <Icon className="size-5" aria-hidden="true" />
        )}
        <span className="flex min-w-0 flex-1 flex-col items-start">
          <span className="flex w-full items-center justify-between gap-3">
            <span className="text-sm font-medium">{option.label}</span>
            {isFutureNode && <Badge variant="secondary">{option.badge}</Badge>}
          </span>
          <span className="text-xs text-muted-foreground">
            {option.description}
          </span>
        </span>
      </span>
    </button>
  );
}

export function NodeSelector({
  open,
  onOpenChange,
  children,
}: NodeSelectorProps) {
  const { setNodes, getNodes, screenToFlowPosition } = useReactFlow();

  const handleNodeSelect = useCallback(
    (selection: NodeTypeOption) => {
      if (isTriggerNodeType(selection.type)) {
        const nodes = getNodes();
        const hasTrigger = nodes.some((node) => isTriggerNodeType(node.type));

        if (hasTrigger) {
          toast.error("Only one trigger is allowed per workflow");
          return;
        }
      }

      setNodes((nodes) => {
        const hasInitialTrigger = nodes.some(
          (node) => node.type === NodeType.INITIAL,
        );

        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2;

        const flowPosition = screenToFlowPosition({
          x: centerX + (Math.random() - 0.5) * 200,
          y: centerY + (Math.random() - 0.5) * 200,
        });

        const newNode = {
          id: createId(),
          data: defaultNodeData(selection.type),
          position: flowPosition,
          type: selection.type,
        };

        if (hasInitialTrigger) {
          return [
            ...nodes.filter((node) => node.type !== NodeType.INITIAL),
            newNode,
          ];
        }

        return [...nodes, newNode];
      });

      onOpenChange(false);
    },
    [setNodes, getNodes, onOpenChange, screenToFlowPosition],
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>What triggers this workflow?</SheetTitle>
          <SheetDescription>
            A trigger is a step that starts your workflow.
          </SheetDescription>
        </SheetHeader>
        <div>
          {triggerNodes.map((nodeType) => (
            <NodeOption
              key={nodeType.type}
              option={nodeType}
              onSelect={handleNodeSelect}
            />
          ))}
        </div>
        <Separator />
        <div>
          {executionNodes.map((nodeType) => (
            <NodeOption
              key={"id" in nodeType ? nodeType.id : nodeType.type}
              option={nodeType}
              onSelect={handleNodeSelect}
            />
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
