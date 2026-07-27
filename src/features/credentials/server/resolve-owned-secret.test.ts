import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CredentialProvider } from "@/generated/prisma";
import {
  OwnedCredentialUnavailableError,
  resolveOwnedCredentialSecret,
} from "./resolve-owned-secret";

describe("owned credential secret resolution", () => {
  it("enforces user and TELEGRAM_BOT provider ownership", async () => {
    const secret = await resolveOwnedCredentialSecret(
      {
        credentialId: "telegram-1",
        userId: "owner",
        provider: CredentialProvider.TELEGRAM_BOT,
      },
      {
        findCredential: async (input) => {
          assert.deepEqual(input, {
            id: "telegram-1",
            userId: "owner",
            provider: CredentialProvider.TELEGRAM_BOT,
          });
          return {
            provider: CredentialProvider.TELEGRAM_BOT,
            encryptedSecret: "encrypted",
            encryptionKeyVersion: 1,
          };
        },
        decrypt: () => "123:bot-token",
      },
    );

    assert.equal(secret, "123:bot-token");
  });

  it("returns the same unavailable error for missing, cross-user, and wrong-provider credentials", async () => {
    for (const findCredential of [
      async () => null,
      async () => ({
        provider: CredentialProvider.GEMINI,
        encryptedSecret: "encrypted",
        encryptionKeyVersion: 1,
      }),
    ]) {
      await assert.rejects(
        resolveOwnedCredentialSecret(
          {
            credentialId: "telegram-1",
            userId: "other",
            provider: CredentialProvider.TELEGRAM_BOT,
          },
          { findCredential, decrypt: () => "must-not-run" },
        ),
        OwnedCredentialUnavailableError,
      );
    }
  });
});
