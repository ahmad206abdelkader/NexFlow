"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { useAtomValue } from "jotai";
import { BotIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { memo, useCallback, useState } from "react";
import { workflowExecutionAtom } from "@/features/editor/stores/atoms";
import { BaseTriggerNode } from "@/features/triggers/components/base-trigger-node";
import { useUpdateWorkflow } from "@/features/workflow/hooks/use-workflows";
import type { NodeType } from "@/generated/prisma";
import type { TelegramTriggerNodeData } from "../schema";
import { TelegramTriggerSettings } from "./trigger-settings";

type TelegramTriggerNodeType = Node<TelegramTriggerNodeData>;

export const TelegramTriggerNode = memo(
  (props: NodeProps<TelegramTriggerNodeType>) => {
    const workflowId = useParams<{ workflowId: string }>()?.workflowId;
    const { getEdges, getNodes } = useReactFlow();
    const saveWorkflow = useUpdateWorkflow();
    const execution = useAtomValue(workflowExecutionAtom);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const nodeExecution =
      execution.workflowId === workflowId
        ? execution.nodeStates[props.id]
        : undefined;
    const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
    const handleSave = useCallback(
      async (data: TelegramTriggerNodeData) => {
        if (!workflowId) {
          throw new Error("The workflow could not be identified.");
        }
        const nodes = getNodes();
        await saveWorkflow.mutateAsync({
          id: workflowId,
          nodes: nodes.map((node) => ({
            id: node.id,
            type: node.type as NodeType,
            position: node.position,
            data: node.id === props.id ? data : node.data,
          })),
          edges: getEdges(),
        });
      },
      [getEdges, getNodes, props.id, saveWorkflow, workflowId],
    );

    return (
      <>
        <BaseTriggerNode
          {...props}
          icon={BotIcon}
          name="Telegram Trigger"
          description="Start when the bot receives a text message"
          status={nodeExecution?.status ?? "IDLE"}
          error={nodeExecution?.error?.message}
          onSettings={handleOpenSettings}
          onDoubleClick={handleOpenSettings}
        />
        <TelegramTriggerSettings
          workflowId={workflowId}
          nodeId={props.id}
          data={props.data}
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          onSave={handleSave}
          executionError={nodeExecution?.error?.message}
        />
      </>
    );
  },
);

TelegramTriggerNode.displayName = "TelegramTriggerNode";
