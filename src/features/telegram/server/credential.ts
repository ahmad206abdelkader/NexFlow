import { resolveOwnedCredentialSecret } from "@/features/credentials/server/resolve-owned-secret";
import { CredentialProvider } from "@/generated/prisma";

export const resolveOwnedTelegramBotToken = (input: {
  credentialId: string;
  userId: string;
}) =>
  resolveOwnedCredentialSecret({
    ...input,
    provider: CredentialProvider.TELEGRAM_BOT,
  });
