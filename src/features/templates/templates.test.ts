import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveWorkflowVariables } from "@/features/workflow/server/resolve-workflow-variables";
import {
  normalizeWorkflowNodes,
  validateWorkflowGraph,
  workflowUpdateInputSchema,
} from "@/features/workflow/server/workflow-save";
import { NodeType, type Prisma } from "@/generated/prisma";
import { instantiateTemplateGraph } from "./server/instantiate-template";
import { getWorkflowTemplate, workflowTemplates } from "./templates";

const requireTemplate = (id: string) => {
  const template = getWorkflowTemplate(id);
  assert.ok(template);
  return template;
};

describe("workflow template registry", () => {
  it("contains the initial templates in their intended order", () => {
    assert.deepEqual(
      workflowTemplates.map((template) => template.id),
      [
        "discord-ai-assistant",
        "telegram-ai-assistant",
        "google-forms-ai-processor",
      ],
    );
  });

  it("defines the exact Discord assistant settings without credentials", () => {
    const template = requireTemplate("discord-ai-assistant");
    assert.deepEqual(
      template.nodes.map((node) => node.type),
      [
        NodeType.DISCORD_TRIGGER,
        NodeType.AI_TEXT_GENERATION,
        NodeType.SEND_DISCORD_REPLY,
      ],
    );
    assert.deepEqual(template.nodes[0]?.data, {
      variableName: "discord",
      credentialId: null,
      commandName: "ask",
      ephemeral: false,
    });
    assert.equal(
      template.nodes[1]?.data.prompt,
      "{{discord.command.options.message}}",
    );
    assert.equal("credentialId" in template.nodes[1].data, false);
    assert.deepEqual(template.nodes[2]?.data, {
      variableName: "discordReply",
      text: "{{aiText.text}}",
    });
  });

  it("defines the exact Telegram assistant settings without credentials", () => {
    const template = requireTemplate("telegram-ai-assistant");
    assert.deepEqual(
      template.nodes.map((node) => node.type),
      [
        NodeType.TELEGRAM_TRIGGER,
        NodeType.AI_TEXT_GENERATION,
        NodeType.SEND_TELEGRAM_MESSAGE,
      ],
    );
    assert.deepEqual(template.nodes[0]?.data, {
      variableName: "telegram",
      credentialId: null,
    });
    assert.equal(template.nodes[1]?.data.prompt, "{{telegram.message.text}}");
    assert.equal("credentialId" in template.nodes[1].data, false);
    assert.deepEqual(template.nodes[2]?.data, {
      variableName: "telegramMessage",
      credentialId: null,
      chatId: "{{telegram.message.chat.id}}",
      text: "{{aiText.text}}",
      disableNotification: false,
    });
  });

  it("uses the current normalized Google Forms response shape", () => {
    const template = requireTemplate("google-forms-ai-processor");
    const graph = instantiateTemplateGraph(template);
    const trigger = graph.nodes[0];
    const ai = graph.nodes[1];
    assert.equal(trigger?.type, NodeType.googleFormsTrigger);
    assert.deepEqual(trigger?.data, { variableName: "googleForm" });
    assert.equal("credentialId" in ai.data, false);

    const resolved = resolveWorkflowVariables(
      ai.id,
      ai.data as Prisma.JsonObject,
      [
        {
          nodeId: trigger.id,
          variableName: "googleForm",
          result: {
            data: {
              eventId: "response-1",
              submittedAt: "2026-08-10T12:00:00.000Z",
              form: { id: "form-1", title: "Feedback" },
              response: {
                id: "response-1",
                answers: { Name: "NexFlow" },
                answerList: [{ question: "Name", value: "NexFlow" }],
              },
            },
          },
        },
      ],
    );

    assert.equal(
      (resolved as { prompt: string }).prompt,
      'Process this Google Forms submission:\n{"Name":"NexFlow"}',
    );
  });

  it("instantiates schema-valid graphs with fresh IDs and connected edges", () => {
    for (const template of workflowTemplates) {
      const first = instantiateTemplateGraph(template);
      const second = instantiateTemplateGraph(template);
      const input = workflowUpdateInputSchema.parse({
        id: `workflow-${template.id}`,
        ...first,
      });
      const nodes = normalizeWorkflowNodes(input.nodes, {
        allowUnconfiguredCredentials: true,
      });

      validateWorkflowGraph(nodes, input.edges);
      assert.equal(nodes.length, template.nodes.length);
      assert.equal(input.edges.length, template.edges.length);
      assert.equal(
        first.nodes.some((node) =>
          second.nodes.some((otherNode) => otherNode.id === node.id),
        ),
        false,
      );
      assert.equal(
        first.edges.some((edge) =>
          second.edges.some((otherEdge) => otherEdge.id === edge.id),
        ),
        false,
      );
      assert.ok(
        input.edges.every(
          (edge) =>
            input.nodes.some((node) => node.id === edge.source) &&
            input.nodes.some((node) => node.id === edge.target),
        ),
      );
    }
  });
});
