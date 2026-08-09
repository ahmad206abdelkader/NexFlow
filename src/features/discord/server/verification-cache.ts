import type { CredentialProvider } from "@/generated/prisma";
import prisma from "@/lib/db";

export type DiscordVerificationEndpointRecord = {
  id: string;
  publicId: string;
  commandName: string;
  userId: string;
  credentialId: string;
  credential: {
    id: string;
    userId: string;
    provider: CredentialProvider;
    encryptedSecret: string;
    encryptionKeyVersion: number;
  };
};

const verificationEndpointSelect = {
  id: true,
  publicId: true,
  commandName: true,
  userId: true,
  credentialId: true,
  credential: {
    select: {
      id: true,
      userId: true,
      provider: true,
      encryptedSecret: true,
      encryptionKeyVersion: true,
    },
  },
} as const;

const globalForDiscordVerification = globalThis as typeof globalThis & {
  discordVerificationEndpoints?: Map<string, DiscordVerificationEndpointRecord>;
};

const verificationEndpoints =
  globalForDiscordVerification.discordVerificationEndpoints ?? new Map();
globalForDiscordVerification.discordVerificationEndpoints =
  verificationEndpoints;

export const preloadDiscordVerificationEndpoints = async () => {
  const endpoints = await prisma.discordInteractionEndpoint.findMany({
    select: verificationEndpointSelect,
  });

  verificationEndpoints.clear();
  for (const endpoint of endpoints) {
    verificationEndpoints.set(endpoint.publicId, endpoint);
  }
};

export const getCachedDiscordVerificationEndpoint = (publicId: string) =>
  verificationEndpoints.get(publicId) ?? null;

export const refreshDiscordVerificationEndpoint = async (publicId: string) => {
  const endpoint = await prisma.discordInteractionEndpoint.findUnique({
    where: { publicId },
    select: verificationEndpointSelect,
  });

  if (endpoint) {
    verificationEndpoints.set(publicId, endpoint);
  } else {
    verificationEndpoints.delete(publicId);
  }

  return endpoint;
};
