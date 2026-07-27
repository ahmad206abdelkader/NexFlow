import { TRPCError } from "@trpc/server";
import type { NodeExecutor } from "@/features/workflow/server/executor-registry";
import type { Prisma } from "@/generated/prisma";
import { normalizedTelegramMessageSchema } from "../schema";

export const executeTelegramTrigger: NodeExecutor = async ({
  triggerInput,
}) => {
  const parsed = normalizedTelegramMessageSchema.safeParse(triggerInput);
  if (!parsed.success) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Telegram Trigger input is invalid.",
    });
  }

  return parsed.data as unknown as Record<string, Prisma.JsonValue>;
};
