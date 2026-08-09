import type { decryptCredentialSecret } from "@/features/credentials/server/encryption";
import type { FindOwnedCredentialSecret } from "@/features/credentials/server/resolve-owned-secret";
import { resolveOwnedCredentialSecret } from "@/features/credentials/server/resolve-owned-secret";
import { CredentialProvider } from "@/generated/prisma";
import { parseDiscordAppCredential } from "../schema";

export const resolveOwnedDiscordAppCredential = async (
  input: {
    credentialId: string;
    userId: string;
  },
  dependencies: {
    findCredential?: FindOwnedCredentialSecret;
    decrypt?: typeof decryptCredentialSecret;
  } = {},
) => {
  const secret = await resolveOwnedCredentialSecret(
    {
      ...input,
      provider: CredentialProvider.DISCORD_APP,
    },
    dependencies,
  );

  return parseDiscordAppCredential(secret);
};
