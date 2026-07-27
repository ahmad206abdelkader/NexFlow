import { CredentialProvider } from "@/generated/prisma";

export const credentialProviderDetails = {
  [CredentialProvider.GEMINI]: {
    label: "Google Gemini",
    secretLabel: "Gemini API Key",
    namePlaceholder: "Production Gemini",
  },
  [CredentialProvider.TELEGRAM_BOT]: {
    label: "Telegram Bot",
    secretLabel: "Telegram Bot Token",
    namePlaceholder: "Customer Support Bot",
  },
} as const;
