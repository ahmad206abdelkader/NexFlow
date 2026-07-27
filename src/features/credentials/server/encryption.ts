import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const ENVELOPE_VERSION = "v1";
const CURRENT_KEY_VERSION = 1;
const NONCE_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

export class CredentialEncryptionConfigurationError extends Error {
  constructor() {
    super("Credential encryption is not configured.");
    this.name = "CredentialEncryptionConfigurationError";
  }
}

export class CredentialDecryptionError extends Error {
  constructor() {
    super("The credential secret could not be decrypted.");
    this.name = "CredentialDecryptionError";
  }
}

const loadEncryptionKey = () => {
  const encodedKey = process.env.CREDENTIAL_ENCRYPTION_KEY;
  if (!encodedKey) {
    throw new CredentialEncryptionConfigurationError();
  }

  let key: Buffer;
  try {
    key = Buffer.from(encodedKey, "base64");
  } catch {
    throw new CredentialEncryptionConfigurationError();
  }

  if (
    key.length !== 32 ||
    key.toString("base64").replace(/=+$/u, "") !==
      encodedKey.trim().replace(/=+$/u, "")
  ) {
    throw new CredentialEncryptionConfigurationError();
  }

  return key;
};

export type EncryptedCredentialSecret = {
  encryptedSecret: string;
  encryptionKeyVersion: number;
};

export const encryptCredentialSecret = (
  plaintext: string,
): EncryptedCredentialSecret => {
  const key = loadEncryptionKey();
  const nonce = randomBytes(NONCE_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, nonce, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authenticationTag = cipher.getAuthTag();

  return {
    encryptedSecret: [
      ENVELOPE_VERSION,
      String(CURRENT_KEY_VERSION),
      nonce.toString("base64url"),
      authenticationTag.toString("base64url"),
      ciphertext.toString("base64url"),
    ].join("."),
    encryptionKeyVersion: CURRENT_KEY_VERSION,
  };
};

export const decryptCredentialSecret = ({
  encryptedSecret,
  encryptionKeyVersion,
}: EncryptedCredentialSecret) => {
  try {
    const [version, encodedKeyVersion, encodedNonce, encodedTag, encodedData] =
      encryptedSecret.split(".");
    const envelopeKeyVersion = Number(encodedKeyVersion);

    if (
      version !== ENVELOPE_VERSION ||
      envelopeKeyVersion !== encryptionKeyVersion ||
      envelopeKeyVersion !== CURRENT_KEY_VERSION ||
      !encodedNonce ||
      !encodedTag ||
      encodedData === undefined
    ) {
      throw new CredentialDecryptionError();
    }

    const nonce = Buffer.from(encodedNonce, "base64url");
    const authenticationTag = Buffer.from(encodedTag, "base64url");
    const ciphertext = Buffer.from(encodedData, "base64url");
    if (
      nonce.length !== NONCE_LENGTH ||
      authenticationTag.length !== AUTH_TAG_LENGTH
    ) {
      throw new CredentialDecryptionError();
    }

    const decipher = createDecipheriv(ALGORITHM, loadEncryptionKey(), nonce, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(authenticationTag);

    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
  } catch (error) {
    if (error instanceof CredentialEncryptionConfigurationError) {
      throw error;
    }
    throw new CredentialDecryptionError();
  }
};
