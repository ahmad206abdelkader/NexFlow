import type { decryptCredentialSecret } from "@/features/credentials/server/encryption";
import {
  type FindOwnedCredentialSecret,
  OwnedCredentialUnavailableError,
  resolveOwnedCredentialSecret,
} from "@/features/credentials/server/resolve-owned-secret";
import { CredentialProvider } from "@/generated/prisma";

export class GeminiCredentialUnavailableError extends Error {
  constructor() {
    super("Selected Gemini credential is unavailable.");
    this.name = "GeminiCredentialUnavailableError";
  }
}

export const resolveOwnedGeminiApiKey = async (
  input: { credentialId: string; userId: string },
  dependencies: {
    findCredential?: FindOwnedCredentialSecret;
    decrypt?: typeof decryptCredentialSecret;
  } = {},
) => {
  try {
    return await resolveOwnedCredentialSecret(
      {
        credentialId: input.credentialId,
        userId: input.userId,
        provider: CredentialProvider.GEMINI,
      },
      dependencies,
    );
  } catch (error) {
    if (error instanceof OwnedCredentialUnavailableError) {
      throw new GeminiCredentialUnavailableError();
    }
    throw error;
  }
};
