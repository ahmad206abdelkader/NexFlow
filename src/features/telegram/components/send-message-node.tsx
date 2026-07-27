"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { useAtomValue } from "jotai";
import { SendIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { memo, useCallback, useState } from "react";
import { workflowExecutionAtom } from "@/features/editor/stores/atoms";
import { BaseExecutionNode } from "@/features/executions/components/base-execution-node";
import { useUpdateWorkflow } from "@/features/workflow/hooks/use-workflows";
import type { NodeType } from "@/generated/prisma";
import type { SendTelegramMessageNodeData } from "../schema";
import { SendTelegramMessageSettings } from "./send-message-settings";

type SendTelegramMessageNodeType = Node<SendTelegramMessageNodeData>;

export const SendTelegramMessageNode = memo(
  (props: NodeProps<SendTelegramMessageNodeType>) => {
    const workflowId = useParams<{ workflowId: string }>()?.workflowId;
    const { getEdges, getNodes } = useReactFlow();
    const saveWorkflow = useUpdateWorkflow();
    const execution = useAtomValue(workflowExecutionAtom);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const nodeExecution = execution.nodeStates[props.id];
    const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
    const handleSave = useCallback(
      async (data: SendTelegramMessageNodeData) => {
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
        <BaseExecutionNode
          {...props}
          icon={SendIcon}
          name="Send Telegram Message"
          description="Send a text message using a Telegram bot"
          status={nodeExecution?.status ?? "IDLE"}
          error={nodeExecution?.error?.message}
          onSettings={handleOpenSettings}
          onDoubleClick={handleOpenSettings}
        />
        <SendTelegramMessageSettings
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

SendTelegramMessageNode.displayName = "SendTelegramMessageNode";
