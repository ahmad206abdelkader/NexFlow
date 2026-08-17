import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { supportMessageSchema } from "./schema";

describe("support message schema", () => {
  it("accepts a useful support request", () => {
    const result = supportMessageSchema.safeParse({
      subject: "Billing question",
      message: "Could you help me understand my latest invoice?",
    });

    assert.equal(result.success, true);
  });

  it("rejects short messages and multiline subjects", () => {
    assert.equal(
      supportMessageSchema.safeParse({
        subject: "Hello\nBcc: someone@example.com",
        message: "This is a valid message body.",
      }).success,
      false,
    );
    assert.equal(
      supportMessageSchema.safeParse({
        subject: "Help",
        message: "Too short",
      }).success,
      false,
    );
  });
});
