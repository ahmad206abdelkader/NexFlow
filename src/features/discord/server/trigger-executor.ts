import { TRPCError } from "@trpc/server";
import type { NodeExecutor } from "@/features/workflow/server/executor-registry";
import type { Prisma } from "@/generated/prisma";
import { normalizedDiscordInteractionSchema } from "../schema";

export const executeDiscordTrigger: NodeExecutor = async ({ triggerInput }) => {
  const parsed = normalizedDiscordInteractionSchema.safeParse(triggerInput);
  if (!parsed.success) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Discord Trigger input is invalid.",
    });
  }

  return parsed.data as unknown as Record<string, Prisma.JsonValue>;
};
