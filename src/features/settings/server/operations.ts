import { settingsCapabilities } from "../capabilities";

export type PrivateAuthSession = {
  id: string;
  token: string;
  userId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  expiresAt: Date | string;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export type PrivateAuthAccount = {
  id: string;
  userId: string;
  providerId: string;
  accountId: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  accessToken?: string | null;
  refreshToken?: string | null;
  idToken?: string | null;
  password?: string | null;
};

export type SettingsAuthGateway = {
  listSessions: () => Promise<PrivateAuthSession[]>;
  listAccounts: () => Promise<PrivateAuthAccount[]>;
  revokeSession: (token: string) => Promise<void>;
  revokeOtherSessions: () => Promise<void>;
};

export type SettingsCurrentUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  createdAt: Date;
};

export class SettingsSessionNotFoundError extends Error {
  constructor() {
    super("Session not found.");
    this.name = "SettingsSessionNotFoundError";
  }
}

export class CurrentSessionRevocationError extends Error {
  constructor() {
    super("The current session cannot be revoked from this action.");
    this.name = "CurrentSessionRevocationError";
  }
}

const providerLabel = (providerId: string) => {
  if (providerId === "credential") return "Email and password";

  return providerId
    .split(/[-_\s]+/u)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(" ");
};

export const summarizeUserAgent = (userAgent?: string | null) => {
  const value = userAgent ?? "";
  const browser = /Edg\//u.test(value)
    ? "Microsoft Edge"
    : /Firefox\//u.test(value)
      ? "Firefox"
      : /Chrome\//u.test(value)
        ? "Chrome"
        : /Safari\//u.test(value) && /Version\//u.test(value)
          ? "Safari"
          : "Unknown browser";
  const operatingSystem = /Windows NT/u.test(value)
    ? "Windows"
    : /Android/u.test(value)
      ? "Android"
      : /iPhone|iPad|iPod/u.test(value)
        ? "iOS"
        : /Mac OS X/u.test(value)
          ? "macOS"
          : /Linux/u.test(value)
            ? "Linux"
            : "Unknown OS";

  return {
    browser,
    operatingSystem,
    label:
      browser === "Unknown browser" && operatingSystem === "Unknown OS"
        ? "Unknown device"
        : `${browser} on ${operatingSystem}`,
  };
};

export const createSettingsOperations = (gateway: SettingsAuthGateway) => ({
  async getOverview(input: {
    currentUser: SettingsCurrentUser;
    currentSessionId: string;
  }) {
    const [sessionsResult, accountsResult] = await Promise.allSettled([
      gateway.listSessions(),
      gateway.listAccounts(),
    ]);
    const privateSessions =
      sessionsResult.status === "fulfilled" ? sessionsResult.value : [];
    const privateAccounts =
      accountsResult.status === "fulfilled" ? accountsResult.value : [];

    const sessions = privateSessions
      .map((session) => {
        const device = summarizeUserAgent(session.userAgent);
        return {
          id: session.id,
          isCurrent: session.id === input.currentSessionId,
          device: device.label,
          browser: device.browser,
          operatingSystem: device.operatingSystem,
          createdAt: new Date(session.createdAt),
          updatedAt: new Date(session.updatedAt),
          expiresAt: new Date(session.expiresAt),
        };
      })
      .sort(
        (left, right) =>
          Number(right.isCurrent) - Number(left.isCurrent) ||
          right.updatedAt.getTime() - left.updatedAt.getTime(),
      );

    const connectedAccounts = privateAccounts
      .map((account) => ({
        provider: providerLabel(account.providerId),
        connectedAt: new Date(account.createdAt),
        isPassword: account.providerId === "credential",
      }))
      .sort((left, right) => {
        if (left.isPassword !== right.isPassword) {
          return Number(right.isPassword) - Number(left.isPassword);
        }
        return left.provider.localeCompare(right.provider);
      });

    return {
      user: {
        id: input.currentUser.id,
        name: input.currentUser.name,
        email: input.currentUser.email,
        image: input.currentUser.image ?? null,
        createdAt: input.currentUser.createdAt,
      },
      capabilities: {
        ...settingsCapabilities,
        passwordAuthentication: connectedAccounts.some(
          (account) => account.isPassword,
        ),
      },
      availability: {
        sessions: sessionsResult.status === "fulfilled",
        connectedAccounts: accountsResult.status === "fulfilled",
      },
      sessions,
      otherSessionCount: sessions.filter((session) => !session.isCurrent)
        .length,
      connectedAccounts,
    };
  },

  async revokeSession(input: { sessionId: string; currentSessionId: string }) {
    if (input.sessionId === input.currentSessionId) {
      throw new CurrentSessionRevocationError();
    }

    const session = (await gateway.listSessions()).find(
      (candidate) => candidate.id === input.sessionId,
    );
    if (!session) {
      throw new SettingsSessionNotFoundError();
    }

    await gateway.revokeSession(session.token);
    return { status: true };
  },

  async revokeOtherSessions(currentSessionId: string) {
    const sessions = await gateway.listSessions();
    const revokedCount = sessions.filter(
      (session) => session.id !== currentSessionId,
    ).length;

    await gateway.revokeOtherSessions();
    return { status: true, revokedCount };
  },
});
