"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { useAtomValue } from "jotai";
import { MessageCircleIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { memo, useCallback, useState } from "react";
import { workflowExecutionAtom } from "@/features/editor/stores/atoms";
import { BaseTriggerNode } from "@/features/triggers/components/base-trigger-node";
import { useUpdateWorkflow } from "@/features/workflow/hooks/use-workflows";
import type { NodeType } from "@/generated/prisma";
import type { DiscordTriggerNodeData } from "../schema";
import { DiscordTriggerSettings } from "./trigger-settings";

type DiscordTriggerNodeType = Node<DiscordTriggerNodeData>;

export const DiscordTriggerNode = memo(
  (props: NodeProps<DiscordTriggerNodeType>) => {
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
      async (data: DiscordTriggerNodeData) => {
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
          icon={MessageCircleIcon}
          name="Discord Trigger"
          description="Start when a Discord slash command is invoked"
          status={nodeExecution?.status ?? "IDLE"}
          error={nodeExecution?.error?.message}
          onSettings={handleOpenSettings}
          onDoubleClick={handleOpenSettings}
        />
        <DiscordTriggerSettings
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

DiscordTriggerNode.displayName = "DiscordTriggerNode";
