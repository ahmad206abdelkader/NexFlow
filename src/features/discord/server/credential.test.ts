import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CredentialProvider } from "@/generated/prisma";
import { serializeDiscordAppCredential } from "../schema";
import { resolveOwnedDiscordAppCredential } from "./credential";

describe("Discord credential resolution", () => {
  it("resolves an owned Discord App credential as structured fields", async () => {
    const plaintext = serializeDiscordAppCredential({
      applicationId: "123456789012345678",
      publicKey: "a".repeat(64),
    });
    const resolved = await resolveOwnedDiscordAppCredential(
      { credentialId: "credential-1", userId: "user-1" },
      {
        findCredential: async ({ id, userId, provider }) => {
          assert.equal(id, "credential-1");
          assert.equal(userId, "user-1");
          assert.equal(provider, CredentialProvider.DISCORD_APP);
          return {
            provider: CredentialProvider.DISCORD_APP,
            encryptedSecret: "ciphertext",
            encryptionKeyVersion: 1,
          };
        },
        decrypt: () => plaintext,
      },
    );

    assert.deepEqual(resolved, {
      applicationId: "123456789012345678",
      publicKey: "a".repeat(64),
    });
  });

  it("rejects a credential owned by another provider", async () => {
    await assert.rejects(
      resolveOwnedDiscordAppCredential(
        { credentialId: "credential-1", userId: "user-1" },
        {
          findCredential: async () => ({
            provider: CredentialProvider.TELEGRAM_BOT,
            encryptedSecret: "ciphertext",
            encryptionKeyVersion: 1,
          }),
          decrypt: () => "should-not-decrypt",
        },
      ),
      /Selected credential is unavailable/,
    );
  });
});
