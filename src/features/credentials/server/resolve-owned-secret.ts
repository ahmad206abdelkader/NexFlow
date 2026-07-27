import type { CredentialProvider } from "@/generated/prisma";
import prisma from "@/lib/db";
import { decryptCredentialSecret } from "./encryption";

export type CredentialSecretRecord = {
  provider: CredentialProvider;
  encryptedSecret: string;
  encryptionKeyVersion: number;
};

export type FindOwnedCredentialSecret = (input: {
  id: string;
  userId: string;
  provider: CredentialProvider;
}) => Promise<CredentialSecretRecord | null>;

const findOwnedCredentialSecret: FindOwnedCredentialSecret = ({
  id,
  userId,
  provider,
}) =>
  prisma.credential.findFirst({
    where: { id, userId, provider },
    select: {
      provider: true,
      encryptedSecret: true,
      encryptionKeyVersion: true,
    },
  });

export class OwnedCredentialUnavailableError extends Error {
  constructor() {
    super("Selected credential is unavailable.");
    this.name = "OwnedCredentialUnavailableError";
  }
}

export const resolveOwnedCredentialSecret = async (
  input: {
    credentialId: string;
    userId: string;
    provider: CredentialProvider;
  },
  dependencies: {
    findCredential?: FindOwnedCredentialSecret;
    decrypt?: typeof decryptCredentialSecret;
  } = {},
) => {
  const credential = await (
    dependencies.findCredential ?? findOwnedCredentialSecret
  )({
    id: input.credentialId,
    userId: input.userId,
    provider: input.provider,
  });

  if (!credential || credential.provider !== input.provider) {
    throw new OwnedCredentialUnavailableError();
  }

  return (dependencies.decrypt ?? decryptCredentialSecret)({
    encryptedSecret: credential.encryptedSecret,
    encryptionKeyVersion: credential.encryptionKeyVersion,
  });
};
