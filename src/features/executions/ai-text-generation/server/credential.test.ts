import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CredentialProvider } from "@/generated/prisma";
import {
  GeminiCredentialUnavailableError,
  resolveOwnedGeminiApiKey,
} from "./credential";

describe("Gemini credential ownership", () => {
  it("loads an owned Gemini credential with all ownership constraints", async () => {
    const key = await resolveOwnedGeminiApiKey(
      { credentialId: "credential-1", userId: "owner-1" },
      {
        findCredential: async (input) => {
          assert.deepEqual(input, {
            id: "credential-1",
            userId: "owner-1",
            provider: CredentialProvider.GEMINI,
          });
          return {
            provider: CredentialProvider.GEMINI,
            encryptedSecret: "encrypted",
            encryptionKeyVersion: 1,
          };
        },
        decrypt: () => "decrypted-key",
      },
    );

    assert.equal(key, "decrypted-key");
  });

  it("rejects a missing or cross-user credential without revealing existence", async () => {
    await assert.rejects(
      resolveOwnedGeminiApiKey(
        { credentialId: "credential-1", userId: "other-user" },
        { findCredential: async () => null },
      ),
      GeminiCredentialUnavailableError,
    );
  });

  it("rejects a wrong-provider record", async () => {
    await assert.rejects(
      resolveOwnedGeminiApiKey(
        { credentialId: "credential-1", userId: "owner-1" },
        {
          findCredential: async () => ({
            provider: "WRONG_PROVIDER" as CredentialProvider,
            encryptedSecret: "encrypted",
            encryptionKeyVersion: 1,
          }),
          decrypt: () => "must-not-run",
        },
      ),
      GeminiCredentialUnavailableError,
    );
  });
});
