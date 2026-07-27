import { parseAsStringLiteral } from "nuqs/server";

export const settingsTabValues = [
  "profile",
  "security",
  "sessions",
  "account",
] as const;

export type SettingsTab = (typeof settingsTabValues)[number];

export const settingsParams = {
  tab: parseAsStringLiteral(settingsTabValues)
    .withDefault("profile")
    .withOptions({ clearOnDefault: true }),
};
