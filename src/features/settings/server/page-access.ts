type SettingsPageDependencies = {
  requireAuth: () => Promise<unknown>;
  prefetchSettings: () => Promise<unknown>;
};

export const prepareSettingsPage = async (
  dependencies: SettingsPageDependencies,
) => {
  const session = await dependencies.requireAuth();
  await dependencies.prefetchSettings();
  return session;
};
