import type { NodeType } from "@/generated/prisma";

export type TemplateDifficulty = "Beginner" | "Intermediate" | "Advanced";

export type TemplateIntegration =
  | "discord"
  | "gemini"
  | "google-forms"
  | "telegram";

export type WorkflowTemplateNode = {
  key: string;
  name: string;
  type: NodeType;
  position: { x: number; y: number };
  data: Record<string, unknown>;
};

export type WorkflowTemplateEdge = {
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
};

export type WorkflowTemplate = {
  id: string;
  name: string;
  description: string;
  category: "AI Assistants" | "Form Automation";
  difficulty: TemplateDifficulty;
  integrations: readonly TemplateIntegration[];
  nodes: readonly WorkflowTemplateNode[];
  edges: readonly WorkflowTemplateEdge[];
  metadata: {
    summary: string;
  };
};
