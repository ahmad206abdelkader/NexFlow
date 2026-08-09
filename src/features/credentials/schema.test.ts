import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CredentialProvider } from "@/generated/prisma";
import {
  createCredentialInputSchema,
  updateCredentialInputSchema,
} from "./schema";

describe("credential input schemas", () => {
  it("accepts Discord Application ID and Public Key without a bot token", () => {
    const parsed = createCredentialInputSchema.parse({
      name: "Support Discord App",
      provider: CredentialProvider.DISCORD_APP,
      applicationId: "123456789012345678",
      publicKey: "A".repeat(64),
    });

    assert.deepEqual(parsed, {
      name: "Support Discord App",
      provider: CredentialProvider.DISCORD_APP,
      applicationId: "123456789012345678",
      publicKey: "a".repeat(64),
    });
    assert.equal("secret" in parsed, false);
  });

  it("requires both Discord fields when replacing the credential", () => {
    const result = updateCredentialInputSchema.safeParse({
      id: "credential-1",
      name: "Support Discord App",
      applicationId: "123456789012345678",
      publicKey: "",
    });

    assert.equal(result.success, false);
  });
});
