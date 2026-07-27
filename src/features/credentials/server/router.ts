import { TRPCError } from "@trpc/server";
import prisma from "@/lib/db";
import { createTRPCRouter, ProtectedProcedure } from "@/trpc/init";
import {
  createCredentialInputSchema,
  credentialIdInputSchema,
  credentialsListInputSchema,
  updateCredentialInputSchema,
} from "../schema";
import {
  CredentialNotFoundError,
  type CredentialRepository,
  createCredentialOperations,
} from "./operations";

const repository: CredentialRepository = {
  listOwned: ({ userId, page, pageSize, search, provider }) =>
    prisma.credential.findMany({
      skip: (page - 1) * pageSize,
      take: pageSize,
      where: {
        userId,
        ...(provider ? { provider } : {}),
        name: { contains: search, mode: "insensitive" },
      },
      orderBy: { updatedAt: "desc" },
    }),
  countOwned: ({ userId, search, provider }) =>
    prisma.credential.count({
      where: {
        userId,
        ...(provider ? { provider } : {}),
        name: { contains: search, mode: "insensitive" },
      },
    }),
  findOwned: (id, userId) =>
    prisma.credential.findFirst({ where: { id, userId } }),
  create: (data) => prisma.credential.create({ data }),
  updateOwned: async (id, userId, data) => {
    const result = await prisma.credential.updateMany({
      where: { id, userId },
      data,
    });
    return result.count === 1
      ? prisma.credential.findFirst({ where: { id, userId } })
      : null;
  },
  deleteOwned: async (id, userId) => {
    const existing = await prisma.credential.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      return null;
    }
    const result = await prisma.credential.deleteMany({
      where: { id, userId },
    });
    return result.count === 1 ? existing : null;
  },
};

const operations = createCredentialOperations(repository);

const runSafely = async <T>(operation: () => Promise<T>) => {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof CredentialNotFoundError) {
      throw new TRPCError({ code: "NOT_FOUND", message: error.message });
    }
    throw error;
  }
};

export const credentialsRouter = createTRPCRouter({
  getMany: ProtectedProcedure.input(credentialsListInputSchema).query(
    ({ ctx, input }) => operations.list({ ...input, userId: ctx.auth.user.id }),
  ),
  getOne: ProtectedProcedure.input(credentialIdInputSchema).query(
    ({ ctx, input }) =>
      runSafely(() =>
        operations.getOne({ ...input, userId: ctx.auth.user.id }),
      ),
  ),
  create: ProtectedProcedure.input(createCredentialInputSchema).mutation(
    ({ ctx, input }) =>
      operations.create({ ...input, userId: ctx.auth.user.id }),
  ),
  update: ProtectedProcedure.input(updateCredentialInputSchema).mutation(
    ({ ctx, input }) =>
      runSafely(() =>
        operations.update({ ...input, userId: ctx.auth.user.id }),
      ),
  ),
  delete: ProtectedProcedure.input(credentialIdInputSchema).mutation(
    ({ ctx, input }) =>
      runSafely(() =>
        operations.delete({ ...input, userId: ctx.auth.user.id }),
      ),
  ),
});
