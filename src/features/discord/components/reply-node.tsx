"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { useAtomValue } from "jotai";
import { ReplyIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { memo, useCallback, useState } from "react";
import { workflowExecutionAtom } from "@/features/editor/stores/atoms";
import { BaseExecutionNode } from "@/features/executions/components/base-execution-node";
import { useUpdateWorkflow } from "@/features/workflow/hooks/use-workflows";
import type { NodeType } from "@/generated/prisma";
import type { SendDiscordReplyNodeData } from "../schema";
import { SendDiscordReplySettings } from "./reply-settings";

type SendDiscordReplyNodeType = Node<SendDiscordReplyNodeData>;

export const SendDiscordReplyNode = memo(
  (props: NodeProps<SendDiscordReplyNodeType>) => {
    const workflowId = useParams<{ workflowId: string }>()?.workflowId;
    const { getEdges, getNodes } = useReactFlow();
    const saveWorkflow = useUpdateWorkflow();
    const execution = useAtomValue(workflowExecutionAtom);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const nodeExecution = execution.nodeStates[props.id];
    const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
    const handleSave = useCallback(
      async (data: SendDiscordReplyNodeData) => {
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
          icon={ReplyIcon}
          name="Send Discord Reply"
          description="Edit the deferred Discord interaction response"
          status={nodeExecution?.status ?? "IDLE"}
          error={nodeExecution?.error?.message}
          onSettings={handleOpenSettings}
          onDoubleClick={handleOpenSettings}
        />
        <SendDiscordReplySettings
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

SendDiscordReplyNode.displayName = "SendDiscordReplyNode";
