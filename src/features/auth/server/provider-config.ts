import type { BetterAuthOptions } from "better-auth";

export type SocialProviderAvailability = {
  github: boolean;
  google: boolean;
};

type ProviderEnvironment = {
  [key: string]: string | undefined;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
};

const hasCredentialPair = (
  clientId: string | undefined,
  clientSecret: string | undefined,
) => Boolean(clientId?.trim() && clientSecret?.trim());

export function getSocialProviderAvailability(
  environment: ProviderEnvironment,
): SocialProviderAvailability {
  return {
    google: hasCredentialPair(
      environment.GOOGLE_CLIENT_ID,
      environment.GOOGLE_CLIENT_SECRET,
    ),
    github: hasCredentialPair(
      environment.GITHUB_CLIENT_ID,
      environment.GITHUB_CLIENT_SECRET,
    ),
  };
}

export function createSocialProviders(
  environment: ProviderEnvironment,
): NonNullable<BetterAuthOptions["socialProviders"]> {
  const availability = getSocialProviderAvailability(environment);
  const providers: NonNullable<BetterAuthOptions["socialProviders"]> = {};

  if (availability.google) {
    providers.google = {
      clientId: environment.GOOGLE_CLIENT_ID as string,
      clientSecret: environment.GOOGLE_CLIENT_SECRET as string,
    };
  }

  if (availability.github) {
    providers.github = {
      clientId: environment.GITHUB_CLIENT_ID as string,
      clientSecret: environment.GITHUB_CLIENT_SECRET as string,
    };
  }

  return providers;
}
