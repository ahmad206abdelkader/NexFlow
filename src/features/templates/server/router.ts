import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  normalizeWorkflowNodes,
  synchronizeWorkflowSave,
  validateWorkflowGraph,
  workflowUpdateInputSchema,
} from "@/features/workflow/server/workflow-save";
import prisma from "@/lib/db";
import { createTRPCRouter, premiumProcedure } from "@/trpc/init";
import { getWorkflowTemplate } from "../templates";
import { instantiateTemplateGraph } from "./instantiate-template";

export const templatesRouter = createTRPCRouter({
  createWorkflow: premiumProcedure
    .input(z.object({ templateId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const template = getWorkflowTemplate(input.templateId);
      if (!template) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Template not found.",
        });
      }

      return prisma.$transaction(async (tx) => {
        const workflow = await tx.workflow.create({
          data: {
            name: template.name,
            userId: ctx.auth.user.id,
          },
        });
        const graph = instantiateTemplateGraph(template);
        const workflowInput = workflowUpdateInputSchema.parse({
          id: workflow.id,
          ...graph,
        });
        const nodes = normalizeWorkflowNodes(workflowInput.nodes, {
          allowUnconfiguredCredentials: true,
        });
        validateWorkflowGraph(nodes, workflowInput.edges);

        return synchronizeWorkflowSave({
          tx,
          input: workflowInput,
          nodes,
          userId: ctx.auth.user.id,
        });
      });
    }),
});
