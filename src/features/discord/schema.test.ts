import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  discordAppCredentialFieldsSchema,
  discordTriggerNodeDataSchema,
  normalizedDiscordInteractionSchema,
  parseDiscordAppCredential,
  sendDiscordReplyNodeDataSchema,
  serializeDiscordAppCredential,
} from "./schema";

describe("Discord schemas", () => {
  it("validates and normalizes application credentials", () => {
    const credential = discordAppCredentialFieldsSchema.parse({
      applicationId: "123456789012345678",
      publicKey: "A".repeat(64),
    });
    assert.equal(credential.publicKey, "a".repeat(64));
    assert.deepEqual(
      parseDiscordAppCredential(serializeDiscordAppCredential(credential)),
      credential,
    );
  });

  it("rejects malformed application credentials", () => {
    assert.equal(
      discordAppCredentialFieldsSchema.safeParse({
        applicationId: "not-an-id",
        publicKey: "short",
      }).success,
      false,
    );
    assert.throws(
      () => parseDiscordAppCredential('{"applicationId":"123"}'),
      /Discord App credential is invalid/,
    );
  });

  it("keeps node settings and normalized interactions token-free", () => {
    const trigger = discordTriggerNodeDataSchema.parse({
      variableName: "discord",
      credentialId: "credential-1",
      commandName: "ask",
      ephemeral: true,
    });
    const reply = sendDiscordReplyNodeDataSchema.parse({
      variableName: "discordReply",
      text: "{{aiText.text}}",
    });
    const interaction = normalizedDiscordInteractionSchema.parse({
      interactionId: "1",
      applicationId: "2",
      command: {
        id: "3",
        name: "ask",
        type: "CHAT_INPUT",
        options: { message: "hello" },
      },
      context: {
        guildId: null,
        channelId: "4",
        locale: "en-US",
        guildLocale: null,
      },
      user: { id: "5", username: "tester", globalName: null },
    });

    assert.equal(
      JSON.stringify({ trigger, reply, interaction })
        .toLowerCase()
        .includes("token"),
      false,
    );
  });
});
