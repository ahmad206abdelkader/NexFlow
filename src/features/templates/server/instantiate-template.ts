import { createId } from "@paralleldrive/cuid2";
import type { WorkflowTemplate } from "../types";

export const instantiateTemplateGraph = (template: WorkflowTemplate) => {
  const nodeIds = new Map<string, string>();
  for (const node of template.nodes) {
    if (nodeIds.has(node.key)) {
      throw new Error(`Template node key "${node.key}" must be unique.`);
    }
    nodeIds.set(node.key, createId());
  }

  const resolveNodeId = (key: string) => {
    const id = nodeIds.get(key);
    if (!id) {
      throw new Error(`Template edge references unknown node key "${key}".`);
    }
    return id;
  };

  return {
    nodes: template.nodes.map((node) => ({
      id: resolveNodeId(node.key),
      type: node.type,
      position: { ...node.position },
      data: { ...node.data },
    })),
    edges: template.edges.map((edge) => ({
      id: createId(),
      source: resolveNodeId(edge.source),
      target: resolveNodeId(edge.target),
      sourceHandle: edge.sourceHandle ?? "main",
      targetHandle: edge.targetHandle ?? "main",
    })),
  };
};
