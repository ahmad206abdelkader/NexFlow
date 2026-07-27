"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { useAtomValue } from "jotai";
import { GlobeIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { memo, useCallback, useState } from "react";
import { workflowExecutionAtom } from "@/features/editor/stores/atoms";
import { useUpdateWorkflow } from "@/features/workflow/hooks/use-workflows";
import { NodeType } from "@/generated/prisma";
import { BaseExecutionNode } from "../base-execution-node";
import { HttpRequestSettings } from "./settings";
import type { HttpRequestNodeData } from "./types";

type HttpRequestNodeType = Node<HttpRequestNodeData>;

export const HttpRequestNode = memo((props: NodeProps<HttpRequestNodeType>) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const params = useParams<{ workflowId: string }>();
  const { getEdges, getNodes } = useReactFlow();
  const saveWorkflow = useUpdateWorkflow();
  const execution = useAtomValue(workflowExecutionAtom);
  const nodeExecution = execution.nodeStates[props.id];
  const nodeData = props.data as HttpRequestNodeData;
  const description = nodeData?.endpoint
    ? `${nodeData.method || "GET"}: ${nodeData.endpoint}`
    : "Not configured";
  const handleOpenSettings = useCallback(() => setSettingsOpen(true), []);
  const handleSaveSettings = useCallback(
    async (data: HttpRequestNodeData) => {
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
        icon={GlobeIcon}
        name="HTTP Request"
        description={description}
        status={nodeExecution?.status ?? "IDLE"}
        error={nodeExecution?.error?.message}
        onSettings={handleOpenSettings}
        onDoubleClick={handleOpenSettings}
      />
      <HttpRequestSettings
        nodeId={props.id}
        data={nodeData}
        open={settingsOpen}
        executionError={nodeExecution?.error?.message}
        onSave={handleSaveSettings}
        onOpenChange={setSettingsOpen}
      />
    </>
  );
});

HttpRequestNode.displayName = "HttpRequestNode";
