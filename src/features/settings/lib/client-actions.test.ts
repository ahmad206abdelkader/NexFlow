import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  changeSettingsPassword,
  SettingsActionError,
  saveSettingsProfile,
} from "./client-actions";

describe("settings client actions", () => {
  it("trims and updates the current profile, then refreshes session UI", async () => {
    const calls: string[] = [];
    const result = await saveSettingsProfile(
      { name: "  Updated User  " },
      {
        updateUser: async ({ name }) => {
          calls.push(`update:${name}`);
          return {};
        },
        refreshSession: async () => {
          calls.push("refresh-session");
        },
        refreshSettings: async () => {
          calls.push("refresh-settings");
        },
      },
    );

    assert.deepEqual(result, { name: "Updated User" });
    assert.deepEqual(calls, [
      "update:Updated User",
      "refresh-session",
      "refresh-settings",
    ]);
  });

  it("rejects invalid names before calling Better Auth", async () => {
    let called = false;

    await assert.rejects(
      saveSettingsProfile(
        { name: " " },
        {
          updateUser: async () => {
            called = true;
            return {};
          },
          refreshSession: async () => undefined,
          refreshSettings: async () => undefined,
        },
      ),
    );
    assert.equal(called, false);
  });

  it("returns only a generic profile error from Better Auth failures", async () => {
    await assert.rejects(
      saveSettingsProfile(
        { name: "Safe Name" },
        {
          updateUser: async () => ({
            error: new Error("database private detail"),
          }),
          refreshSession: async () => undefined,
          refreshSettings: async () => undefined,
        },
      ),
      (error: unknown) =>
        error instanceof SettingsActionError &&
        !error.message.includes("database private detail"),
    );
  });

  it("rejects mismatched passwords before calling Better Auth", async () => {
    let called = false;

    await assert.rejects(
      changeSettingsPassword(
        {
          currentPassword: "current-password",
          newPassword: "new-password",
          confirmPassword: "different-password",
        },
        async () => {
          called = true;
          return {};
        },
      ),
    );
    assert.equal(called, false);
  });

  it("changes a valid password and returns cleared sensitive fields", async () => {
    let received:
      | {
          currentPassword: string;
          newPassword: string;
          revokeOtherSessions: false;
        }
      | undefined;
    const cleared = await changeSettingsPassword(
      {
        currentPassword: "current-password",
        newPassword: "new-password",
        confirmPassword: "new-password",
      },
      async (input) => {
        received = input;
        return {};
      },
    );

    assert.deepEqual(received, {
      currentPassword: "current-password",
      newPassword: "new-password",
      revokeOtherSessions: false,
    });
    assert.deepEqual(cleared, {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    assert.equal(JSON.stringify(cleared).includes("current-password"), false);
  });

  it("returns a generic error for an incorrect current password", async () => {
    await assert.rejects(
      changeSettingsPassword(
        {
          currentPassword: "private-current-password",
          newPassword: "new-password",
          confirmPassword: "new-password",
        },
        async () => ({
          error: new Error(
            "INVALID_PASSWORD private-current-password stack trace",
          ),
        }),
      ),
      (error: unknown) =>
        error instanceof SettingsActionError &&
        !error.message.includes("private-current-password") &&
        !error.message.includes("stack trace"),
    );
  });
});
