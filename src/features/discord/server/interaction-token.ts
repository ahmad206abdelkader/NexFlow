import {
  decryptCredentialSecret,
  type EncryptedCredentialSecret,
  encryptCredentialSecret,
} from "@/features/credentials/server/encryption";

export type EncryptedDiscordInteractionToken = {
  encryptedInteractionToken: string;
  encryptionKeyVersion: number;
};

export const encryptDiscordInteractionToken = (
  token: string,
  encrypt: (
    value: string,
  ) => EncryptedCredentialSecret = encryptCredentialSecret,
): EncryptedDiscordInteractionToken => {
  if (!token || token.length > 2_048) {
    throw new Error("The Discord interaction token is invalid.");
  }

  const encrypted = encrypt(token);
  return {
    encryptedInteractionToken: encrypted.encryptedSecret,
    encryptionKeyVersion: encrypted.encryptionKeyVersion,
  };
};

export const decryptDiscordInteractionToken = (
  encrypted: EncryptedDiscordInteractionToken,
  decrypt: (
    value: EncryptedCredentialSecret,
  ) => string = decryptCredentialSecret,
) =>
  decrypt({
    encryptedSecret: encrypted.encryptedInteractionToken,
    encryptionKeyVersion: encrypted.encryptionKeyVersion,
  });
