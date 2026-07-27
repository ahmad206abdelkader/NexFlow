"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { useAtomValue } from "jotai";
import { SparklesIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { memo, useCallback, useState } from "react";
import { workflowExecutionAtom } from "@/features/editor/stores/atoms";
import { useUpdateWorkflow } from "@/features/workflow/hooks/use-workflows";
import { NodeType } from "@/generated/prisma";
import { BaseExecutionNode } from "../base-execution-node";
import { AiTextGenerationSettings } from "./settings";
import type { AiTextGenerationNodeData } from "./types";

type AiTextGenerationNodeType = Node<AiTextGenerationNodeData>;

export const AiTextGenerationNode = memo(
  (props: NodeProps<AiTextGenerationNodeType>) => {
    const [settingsOpen, setSettingsOpen] = useState(false);
    const params = useParams<{ workflowId: string }>();
    const { getEdges, getNodes } = useReactFlow();
    const saveWorkflow = useUpdateWorkflow();
    const execution = useAtomValue(workflowExecutionAtom);
    const nodeExecution = execution.nodeStates[props.id];
    const nodeData = props.data as AiTextGenerationNodeData;
    const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
    const handleSaveSettings = useCallback(
      async (data: AiTextGenerationNodeData) => {
        const workflowId = params?.workflowId;
        const nodes = getNodes();

        if (!workflowId) {
          throw new Error("The workflow could not be identified.");
        }

        if (
          nodes.some(
            (node) =>
              !node.type ||
              !Object.values(NodeType).includes(node.type as NodeType),
          )
        ) {
          throw new Error("The workflow contains an unsupported node type.");
        }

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
      [getEdges, getNodes, params?.workflowId, props.id, saveWorkflow],
    );

    return (
      <>
        <BaseExecutionNode
          {...props}
          id={props.id}
          icon={SparklesIcon}
          name="AI Text Generation"
          description="Generate a text response using AI"
          status={nodeExecution?.status ?? "IDLE"}
          error={nodeExecution?.error?.message}
          onSettings={handleOpenSettings}
          onDoubleClick={handleOpenSettings}
        />
        <AiTextGenerationSettings
          nodeId={props.id}
          data={nodeData}
          open={settingsOpen}
          executionError={nodeExecution?.error?.message}
          onSave={handleSaveSettings}
          onOpenChange={setSettingsOpen}
        />
      </>
    );
  },
);

AiTextGenerationNode.displayName = "AiTextGenerationNode";
