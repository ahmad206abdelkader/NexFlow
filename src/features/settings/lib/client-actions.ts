import {
  type SettingsPasswordValues,
  type SettingsProfileValues,
  settingsPasswordSchema,
  settingsProfileSchema,
} from "../schema";

type AuthActionResponse = {
  error?: unknown;
};

export class SettingsActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SettingsActionError";
  }
}

export const saveSettingsProfile = async (
  values: SettingsProfileValues,
  actions: {
    updateUser: (input: { name: string }) => Promise<AuthActionResponse>;
    refreshSession: () => Promise<unknown>;
    refreshSettings: () => Promise<unknown>;
  },
) => {
  const input = settingsProfileSchema.parse(values);
  const response = await actions.updateUser({ name: input.name });
  if (response.error) {
    throw new SettingsActionError(
      "Unable to update your profile. Please try again.",
    );
  }

  await actions.refreshSession();
  await actions.refreshSettings();
  return input;
};

export const changeSettingsPassword = async (
  values: SettingsPasswordValues,
  action: (input: {
    currentPassword: string;
    newPassword: string;
    revokeOtherSessions: false;
  }) => Promise<AuthActionResponse>,
) => {
  const input = settingsPasswordSchema.parse(values);
  const response = await action({
    currentPassword: input.currentPassword,
    newPassword: input.newPassword,
    revokeOtherSessions: false,
  });
  if (response.error) {
    throw new SettingsActionError(
      "Unable to change your password. Check your current password and try again.",
    );
  }

  return {
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  } satisfies SettingsPasswordValues;
};
