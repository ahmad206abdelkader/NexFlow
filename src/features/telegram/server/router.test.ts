import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TRPCError } from "@trpc/server";
import { NodeType } from "@/generated/prisma";
import { authorizeTelegramTrigger } from "./router";

describe("Telegram webhook ownership", () => {
  it("authorizes only an owned Telegram Trigger", async () => {
    const input = {
      workflowId: "workflow-1",
      triggerNodeId: "telegram-trigger",
      userId: "user-1",
    };
    const trigger = await authorizeTelegramTrigger(input, async (lookup) => {
      assert.deepEqual(lookup, input);
      return {
        id: "telegram-trigger",
        type: NodeType.TELEGRAM_TRIGGER,
        data: { variableName: "telegram", credentialId: "credential-1" },
      };
    });

    assert.equal(trigger.id, "telegram-trigger");
  });

  it("uses the same not-found response for cross-user and wrong-type nodes", async () => {
    for (const lookup of [
      async () => null,
      async () => ({
        id: "telegram-trigger",
        type: NodeType.HTTP_REQUIST,
        data: {},
      }),
    ]) {
      await assert.rejects(
        () =>
          authorizeTelegramTrigger(
            {
              workflowId: "workflow-1",
              triggerNodeId: "telegram-trigger",
              userId: "other-user",
            },
            lookup,
          ),
        (error: unknown) =>
          error instanceof TRPCError &&
          error.code === "NOT_FOUND" &&
          error.message === "The Telegram trigger was not found.",
      );
    }
  });
});
