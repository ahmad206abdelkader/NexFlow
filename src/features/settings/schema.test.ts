import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { settingsParams, settingsTabValues } from "./params";
import { settingsNameSchema, settingsPasswordSchema } from "./schema";

describe("settings validation and tabs", () => {
  it("accepts a trimmed valid name and enforces name bounds", () => {
    assert.equal(settingsNameSchema.parse("  Nexflow User  "), "Nexflow User");
    assert.equal(settingsNameSchema.safeParse(" ").success, false);
    assert.equal(settingsNameSchema.safeParse("x".repeat(81)).success, false);
  });

  it("enforces Better Auth's current password length and confirmation rules", () => {
    assert.equal(
      settingsPasswordSchema.safeParse({
        currentPassword: "current",
        newPassword: "short",
        confirmPassword: "short",
      }).success,
      false,
    );
    assert.equal(
      settingsPasswordSchema.safeParse({
        currentPassword: "current",
        newPassword: "valid-password",
        confirmPassword: "different-password",
      }).success,
      false,
    );
  });

  it("defines accessible mobile tabs and defaults invalid or missing values to profile", () => {
    assert.deepEqual(settingsTabValues, [
      "profile",
      "security",
      "sessions",
      "account",
    ]);
    assert.equal(settingsParams.tab.defaultValue, "profile");
    assert.equal(settingsParams.tab.parse("invalid"), null);
    assert.equal(settingsParams.tab.parse("sessions"), "sessions");
  });
});
