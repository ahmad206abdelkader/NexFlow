type AuthError = {
  code?: unknown;
};

type OAuthSearchParams = {
  error?: string | string[];
  provider?: string | string[];
};

const firstValue = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export const getSignInErrorMessage = () => "Invalid email or password.";

export function getSignUpErrorMessage(error: unknown) {
  const code =
    typeof error === "object" && error !== null
      ? String((error as AuthError).code ?? "")
      : "";

  if (
    code === "USER_ALREADY_EXISTS" ||
    code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
  ) {
    return "An account with this email already exists.";
  }

  return "Unable to create your account. Please try again.";
}

export function getOAuthCallbackErrorMessage(params: OAuthSearchParams) {
  const error = firstValue(params.error)?.toLowerCase();
  if (!error) {
    return undefined;
  }

  const provider = firstValue(params.provider)?.toLowerCase();
  if (
    provider === "google" &&
    (error === "access_denied" || error === "cancelled" || error === "canceled")
  ) {
    return "Google authentication was cancelled.";
  }

  if (provider === "google") {
    return "Unable to continue with Google.";
  }

  if (provider === "github") {
    return "Unable to continue with GitHub.";
  }

  return "Authentication provider is currently unavailable.";
}
