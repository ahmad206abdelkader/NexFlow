import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decryptDiscordInteractionToken,
  encryptDiscordInteractionToken,
} from "./interaction-token";

describe("Discord interaction token encryption", () => {
  it("maps interaction tokens into the existing encrypted envelope", () => {
    const encrypted = encryptDiscordInteractionToken(
      "server-only-interaction-token",
      (value) => ({
        encryptedSecret: `ciphertext:${value.length}`,
        encryptionKeyVersion: 1,
      }),
    );

    assert.deepEqual(encrypted, {
      encryptedInteractionToken: "ciphertext:29",
      encryptionKeyVersion: 1,
    });
    assert.equal(JSON.stringify(encrypted).includes("server-only"), false);
    assert.equal(
      decryptDiscordInteractionToken(encrypted, ({ encryptedSecret }) => {
        assert.equal(encryptedSecret, "ciphertext:29");
        return "decrypted-token";
      }),
      "decrypted-token",
    );
  });

  it("rejects missing interaction tokens before encryption", () => {
    assert.throws(
      () =>
        encryptDiscordInteractionToken("", () => {
          throw new Error("must not encrypt");
        }),
      /interaction token is invalid/,
    );
  });
});
