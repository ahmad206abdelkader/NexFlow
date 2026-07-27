import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  CredentialDecryptionError,
  CredentialEncryptionConfigurationError,
  decryptCredentialSecret,
  encryptCredentialSecret,
} from "./encryption";

const TEST_KEY = Buffer.alloc(32, 7).toString("base64");

beforeEach(() => {
  process.env.CREDENTIAL_ENCRYPTION_KEY = TEST_KEY;
});

afterEach(() => {
  delete process.env.CREDENTIAL_ENCRYPTION_KEY;
});

describe("credential encryption", () => {
  it("round trips through AES-256-GCM without embedding plaintext", () => {
    const secret = "gemini-test-key";
    const encrypted = encryptCredentialSecret(secret);

    assert.equal(encrypted.encryptedSecret.includes(secret), false);
    assert.equal(decryptCredentialSecret(encrypted), secret);
  });

  it("uses a fresh nonce for every encryption", () => {
    const first = encryptCredentialSecret("same-secret");
    const second = encryptCredentialSecret("same-secret");

    assert.notEqual(first.encryptedSecret, second.encryptedSecret);
  });

  it("rejects a tampered authenticated envelope", () => {
    const encrypted = encryptCredentialSecret("gemini-test-key");
    const parts = encrypted.encryptedSecret.split(".");
    const ciphertext = parts[4] ?? "";
    parts[4] = `${ciphertext[0] === "A" ? "B" : "A"}${ciphertext.slice(1)}`;

    assert.throws(
      () =>
        decryptCredentialSecret({
          ...encrypted,
          encryptedSecret: parts.join("."),
        }),
      CredentialDecryptionError,
    );
  });

  it("fails safely when the encryption key is missing", () => {
    delete process.env.CREDENTIAL_ENCRYPTION_KEY;

    assert.throws(
      () => encryptCredentialSecret("gemini-test-key"),
      CredentialEncryptionConfigurationError,
    );
  });
});
