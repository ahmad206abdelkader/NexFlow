import { TRPCError } from "@trpc/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { createTRPCRouter, ProtectedProcedure } from "@/trpc/init";
import { settingsSessionIdSchema } from "../schema";
import {
  CurrentSessionRevocationError,
  createSettingsOperations,
  type SettingsAuthGateway,
  SettingsSessionNotFoundError,
} from "./operations";

const createGateway = async (): Promise<SettingsAuthGateway> => {
  const requestHeaders = await headers();

  return {
    listSessions: () => auth.api.listSessions({ headers: requestHeaders }),
    listAccounts: () => auth.api.listUserAccounts({ headers: requestHeaders }),
    async revokeSession(token) {
      await auth.api.revokeSession({
        body: { token },
        headers: requestHeaders,
      });
    },
    async revokeOtherSessions() {
      await auth.api.revokeOtherSessions({ headers: requestHeaders });
    },
  };
};

const runSafely = async <T>(operation: () => Promise<T>) => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof CurrentSessionRevocationError) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: error.message,
      });
    }
    if (error instanceof SettingsSessionNotFoundError) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Session not found.",
      });
    }
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Unable to update account sessions.",
    });
  }
};

export const settingsRouter = createTRPCRouter({
  getOverview: ProtectedProcedure.query(async ({ ctx }) => {
    const operations = createSettingsOperations(await createGateway());

    try {
      return await operations.getOverview({
        currentUser: {
          id: ctx.auth.user.id,
          name: ctx.auth.user.name ?? "",
          email: ctx.auth.user.email,
          image: ctx.auth.user.image,
          createdAt: ctx.auth.user.createdAt,
        },
        currentSessionId: ctx.auth.session.id,
      });
    } catch {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to load account settings.",
      });
    }
  }),
  revokeSession: ProtectedProcedure.input(settingsSessionIdSchema).mutation(
    async ({ ctx, input }) => {
      const operations = createSettingsOperations(await createGateway());
      return runSafely(() =>
        operations.revokeSession({
          sessionId: input.sessionId,
          currentSessionId: ctx.auth.session.id,
        }),
      );
    },
  ),
  revokeOtherSessions: ProtectedProcedure.mutation(async ({ ctx }) => {
    const operations = createSettingsOperations(await createGateway());
    return runSafely(() => operations.revokeOtherSessions(ctx.auth.session.id));
  }),
});
