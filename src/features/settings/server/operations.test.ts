import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CurrentSessionRevocationError,
  createSettingsOperations,
  type PrivateAuthAccount,
  type PrivateAuthSession,
  type SettingsAuthGateway,
  SettingsSessionNotFoundError,
  summarizeUserAgent,
} from "./operations";

const at = (hour: number) =>
  new Date(`2026-07-27T${String(hour).padStart(2, "0")}:00:00.000Z`);

const sessions: PrivateAuthSession[] = [
  {
    id: "session-current",
    token: "current-private-token",
    userId: "user-1",
    createdAt: at(8),
    updatedAt: at(12),
    expiresAt: new Date("2026-08-03T08:00:00.000Z"),
    ipAddress: "192.0.2.10",
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/537.36 Chrome/126.0 Safari/537.36",
  },
  {
    id: "session-other",
    token: "other-private-token",
    userId: "user-1",
    createdAt: at(7),
    updatedAt: at(11),
    expiresAt: new Date("2026-08-03T07:00:00.000Z"),
    ipAddress: "198.51.100.25",
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Gecko/20100101 Firefox/128.0",
  },
];

const accounts: PrivateAuthAccount[] = [
  {
    id: "account-credential",
    userId: "user-1",
    providerId: "credential",
    accountId: "private-account-id",
    createdAt: at(6),
    updatedAt: at(6),
    password: "private-password-hash",
  },
  {
    id: "account-google",
    userId: "user-1",
    providerId: "google",
    accountId: "private-google-id",
    createdAt: at(5),
    updatedAt: at(5),
    accessToken: "private-access-token",
    refreshToken: "private-refresh-token",
    idToken: "private-id-token",
  },
];

const createGateway = (
  sessionRecords = sessions,
  accountRecords = accounts,
) => {
  const revokedTokens: string[] = [];
  let revokeOtherSessionsCount = 0;
  const gateway: SettingsAuthGateway = {
    listSessions: async () => sessionRecords,
    listAccounts: async () => accountRecords,
    revokeSession: async (token) => {
      revokedTokens.push(token);
    },
    revokeOtherSessions: async () => {
      revokeOtherSessionsCount += 1;
    },
  };

  return {
    gateway,
    revokedTokens,
    getRevokeOtherSessionsCount: () => revokeOtherSessionsCount,
  };
};

const currentUser = {
  id: "user-1",
  name: "Nexflow User",
  email: "user@example.com",
  image: null,
  createdAt: at(1),
};

describe("settings operations", () => {
  it("identifies the current session and returns only safe session fields", async () => {
    const { gateway } = createGateway();
    const result = await createSettingsOperations(gateway).getOverview({
      currentUser,
      currentSessionId: "session-current",
    });

    assert.equal(result.sessions[0]?.isCurrent, true);
    assert.equal(result.sessions[0]?.device, "Chrome on macOS");
    assert.equal(result.sessions[1]?.device, "Firefox on Windows");
    assert.equal(result.otherSessionCount, 1);
    assert.deepEqual(Object.keys(result.sessions[0] ?? {}).sort(), [
      "browser",
      "createdAt",
      "device",
      "expiresAt",
      "id",
      "isCurrent",
      "operatingSystem",
      "updatedAt",
    ]);
    assert.equal(JSON.stringify(result).includes("private-token"), false);
    assert.equal(JSON.stringify(result).includes("192.0.2.10"), false);
  });

  it("renders connected providers safely and detects password support", async () => {
    const { gateway } = createGateway();
    const result = await createSettingsOperations(gateway).getOverview({
      currentUser,
      currentSessionId: "session-current",
    });
    const serialized = JSON.stringify(result);

    assert.equal(result.capabilities.passwordAuthentication, true);
    assert.deepEqual(
      result.connectedAccounts.map((account) => account.provider),
      ["Email and password", "Google"],
    );
    assert.deepEqual(Object.keys(result.connectedAccounts[0] ?? {}).sort(), [
      "connectedAt",
      "isPassword",
      "provider",
    ]);
    assert.equal(serialized.includes("private-password-hash"), false);
    assert.equal(serialized.includes("private-access-token"), false);
    assert.equal(serialized.includes("private-refresh-token"), false);
    assert.equal(serialized.includes("private-id-token"), false);
    assert.equal(serialized.includes("private-account-id"), false);
  });

  it("shows safe capabilities for an OAuth-only account", async () => {
    const oauthAccount = accounts.filter(
      (account) => account.providerId === "google",
    );
    const { gateway } = createGateway(sessions, oauthAccount);
    const result = await createSettingsOperations(gateway).getOverview({
      currentUser,
      currentSessionId: "session-current",
    });

    assert.equal(result.capabilities.passwordAuthentication, false);
    assert.equal(result.capabilities.emailChange, false);
    assert.equal(result.capabilities.emailVerification, false);
    assert.equal(result.capabilities.accountLinking, false);
    assert.equal(result.capabilities.accountDeletion, false);
  });

  it("revokes an owned non-current session without returning its token", async () => {
    const { gateway, revokedTokens } = createGateway();
    const result = await createSettingsOperations(gateway).revokeSession({
      sessionId: "session-other",
      currentSessionId: "session-current",
    });

    assert.deepEqual(result, { status: true });
    assert.deepEqual(revokedTokens, ["other-private-token"]);
    assert.equal(JSON.stringify(result).includes("other-private-token"), false);
  });

  it("rejects current and cross-user session revocation", async () => {
    const { gateway, revokedTokens } = createGateway();
    const operations = createSettingsOperations(gateway);

    await assert.rejects(
      operations.revokeSession({
        sessionId: "session-current",
        currentSessionId: "session-current",
      }),
      CurrentSessionRevocationError,
    );
    await assert.rejects(
      operations.revokeSession({
        sessionId: "foreign-session",
        currentSessionId: "session-current",
      }),
      SettingsSessionNotFoundError,
    );
    assert.deepEqual(revokedTokens, []);
  });

  it("revokes all other sessions through Better Auth and preserves the current count", async () => {
    const { gateway, getRevokeOtherSessionsCount } = createGateway();
    const result =
      await createSettingsOperations(gateway).revokeOtherSessions(
        "session-current",
      );

    assert.deepEqual(result, { status: true, revokedCount: 1 });
    assert.equal(getRevokeOtherSessionsCount(), 1);
  });

  it("returns stable empty session and connected-account states", async () => {
    const { gateway } = createGateway([], []);
    const result = await createSettingsOperations(gateway).getOverview({
      currentUser,
      currentSessionId: "session-current",
    });

    assert.deepEqual(result.sessions, []);
    assert.equal(result.otherSessionCount, 0);
    assert.deepEqual(result.connectedAccounts, []);
    assert.equal(result.capabilities.passwordAuthentication, false);
    assert.deepEqual(result.availability, {
      sessions: true,
      connectedAccounts: true,
    });
  });

  it("keeps account settings available when fresh-session listing is rejected", async () => {
    const { gateway } = createGateway();
    gateway.listSessions = async () => {
      throw new Error("SESSION_NOT_FRESH");
    };

    const result = await createSettingsOperations(gateway).getOverview({
      currentUser,
      currentSessionId: "session-current",
    });

    assert.deepEqual(result.sessions, []);
    assert.equal(result.otherSessionCount, 0);
    assert.equal(result.availability.sessions, false);
    assert.equal(result.availability.connectedAccounts, true);
    assert.equal(result.capabilities.passwordAuthentication, true);
    assert.equal(result.connectedAccounts[0]?.provider, "Email and password");
  });

  it("keeps profile settings available when connected accounts cannot be loaded", async () => {
    const { gateway } = createGateway();
    gateway.listAccounts = async () => {
      throw new Error("ACCOUNT_LOOKUP_FAILED");
    };

    const result = await createSettingsOperations(gateway).getOverview({
      currentUser,
      currentSessionId: "session-current",
    });

    assert.equal(result.user.email, currentUser.email);
    assert.equal(result.availability.sessions, true);
    assert.equal(result.availability.connectedAccounts, false);
    assert.deepEqual(result.connectedAccounts, []);
    assert.equal(result.capabilities.passwordAuthentication, false);
  });

  it("normalizes serialized Better Auth dates before sorting and returning them", async () => {
    const serializedSessions = sessions.map((session) => ({
      ...session,
      createdAt: new Date(session.createdAt).toISOString(),
      updatedAt: new Date(session.updatedAt).toISOString(),
      expiresAt: new Date(session.expiresAt).toISOString(),
    }));
    const serializedAccounts = accounts.map((account) => ({
      ...account,
      createdAt: new Date(account.createdAt).toISOString(),
      updatedAt: new Date(account.updatedAt).toISOString(),
    }));
    const { gateway } = createGateway(serializedSessions, serializedAccounts);

    const result = await createSettingsOperations(gateway).getOverview({
      currentUser,
      currentSessionId: "session-current",
    });

    assert.equal(result.sessions[0]?.isCurrent, true);
    assert.ok(result.sessions[0]?.updatedAt instanceof Date);
    assert.ok(result.connectedAccounts[0]?.connectedAt instanceof Date);
  });

  it("summarizes unknown user agents without exposing the raw value", () => {
    const summary = summarizeUserAgent("PrivateCustomAgent/secret-value");

    assert.deepEqual(summary, {
      browser: "Unknown browser",
      operatingSystem: "Unknown OS",
      label: "Unknown device",
    });
    assert.equal(JSON.stringify(summary).includes("secret-value"), false);
  });
});
