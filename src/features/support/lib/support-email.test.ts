import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSupportEmailUrl, SUPPORT_EMAIL } from "./support-email";

describe("support email", () => {
  it("addresses the configured inbox and safely encodes user input", () => {
    const url = buildSupportEmailUrl({
      user: { name: "Ahmad & Team", email: "user@example.com" },
      subject: "Billing & plans",
      message: "I need help with my subscription.\nPlease contact me.",
    });

    assert.equal(url.startsWith(`mailto:${SUPPORT_EMAIL}?`), true);

    const parsed = new URL(url);
    assert.equal(
      parsed.searchParams.get("subject"),
      "[NexFlow Support] Billing & plans",
    );
    assert.equal(
      parsed.searchParams.get("body"),
      [
        "Name: Ahmad & Team",
        "Account email: user@example.com",
        "",
        "I need help with my subscription.\nPlease contact me.",
      ].join("\r\n"),
    );
  });

  it("trims the subject and message", () => {
    const url = buildSupportEmailUrl({
      user: { name: "User", email: "user@example.com" },
      subject: "  A question  ",
      message: "  Message content  ",
    });
    const parsed = new URL(url);

    assert.equal(
      parsed.searchParams.get("subject"),
      "[NexFlow Support] A question",
    );
    assert.equal(
      parsed.searchParams.get("body")?.endsWith("Message content"),
      true,
    );
  });
});
