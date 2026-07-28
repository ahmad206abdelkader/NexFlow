"use client";

import { authClient } from "@/lib/auth-client";

type AuthActionResult = {
  error: unknown;
};

type EmailSignInInput = {
  callbackURL: string;
  email: string;
  password: string;
};

type EmailSignUpInput = EmailSignInInput & {
  name: string;
};

export type SocialProvider = "github" | "google";

type SocialSignInInput = {
  callbackURL: string;
  errorCallbackURL: string;
  provider: SocialProvider;
  requestSignUp?: boolean;
};

export type AuthActions = {
  signInEmail: (input: EmailSignInInput) => Promise<AuthActionResult>;
  signInSocial: (input: SocialSignInInput) => Promise<AuthActionResult>;
  signUpEmail: (input: EmailSignUpInput) => Promise<AuthActionResult>;
};

type BetterAuthClientGateway = {
  signIn: {
    email: (input: EmailSignInInput) => Promise<AuthActionResult>;
    social: (input: SocialSignInInput) => Promise<AuthActionResult>;
  };
  signUp: {
    email: (input: EmailSignUpInput) => Promise<AuthActionResult>;
  };
};

export const createBetterAuthActions = (
  client: BetterAuthClientGateway,
): AuthActions => ({
  async signInEmail(input) {
    const result = await client.signIn.email(input);
    return { error: result.error };
  },
  async signInSocial(input) {
    const result = await client.signIn.social(input);
    return { error: result.error };
  },
  async signUpEmail(input) {
    const result = await client.signUp.email(input);
    return { error: result.error };
  },
});

export const betterAuthActions = createBetterAuthActions(authClient);
