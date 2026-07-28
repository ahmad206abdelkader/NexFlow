"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { SocialProviderAvailability } from "@/features/auth/server/provider-config";
import {
  type AuthActions,
  betterAuthActions,
  type SocialProvider,
} from "./auth-actions";
import { AuthErrorMessage } from "./auth-card";

type SocialAuthButtonsProps = {
  actions?: AuthActions;
  disabled: boolean;
  initialError?: string;
  mode: "login" | "signup";
  providers: SocialProviderAvailability;
};

const providerLabel: Record<SocialProvider, string> = {
  google: "Google",
  github: "GitHub",
};

export function SocialAuthButtons({
  actions = betterAuthActions,
  disabled,
  initialError,
  mode,
  providers,
}: SocialAuthButtonsProps) {
  const redirecting = useRef(false);
  const [pendingProvider, setPendingProvider] = useState<SocialProvider | null>(
    null,
  );
  const [error, setError] = useState(initialError);

  const continueWith = async (provider: SocialProvider) => {
    if (redirecting.current || disabled || !providers[provider]) {
      return;
    }

    redirecting.current = true;
    setPendingProvider(provider);
    setError(undefined);

    try {
      const result = await actions.signInSocial({
        provider,
        callbackURL: "/dashboard",
        errorCallbackURL: `/${mode}?provider=${provider}`,
        requestSignUp: mode === "signup",
      });

      if (result.error) {
        setError(`Unable to continue with ${providerLabel[provider]}.`);
        redirecting.current = false;
        setPendingProvider(null);
      }
    } catch {
      setError(`Unable to continue with ${providerLabel[provider]}.`);
      redirecting.current = false;
      setPendingProvider(null);
    }
  };

  const renderButton = (provider: SocialProvider) => {
    const label = providerLabel[provider];
    const configured = providers[provider];
    const isPending = pendingProvider === provider;

    return (
      <Button
        key={provider}
        variant="outline"
        className="h-11 rounded-xl border-border/80 bg-background/70 shadow-xs transition-[background-color,border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-background hover:shadow-sm motion-reduce:transform-none"
        type="button"
        aria-busy={isPending}
        disabled={disabled || pendingProvider !== null || !configured}
        onClick={() => void continueWith(provider)}
      >
        {isPending ? (
          <Spinner />
        ) : (
          <Image
            alt=""
            aria-hidden="true"
            className={provider === "github" ? "dark:invert" : undefined}
            src={`/logos/${provider}.svg`}
            width={18}
            height={18}
          />
        )}
        {configured
          ? isPending
            ? `Connecting to ${label}...`
            : `Continue with ${label}`
          : `${label} — Not configured`}
      </Button>
    );
  };

  return (
    <div className="space-y-3" data-auth-section="social">
      <AuthErrorMessage message={error} />
      <div className="grid gap-3 sm:grid-cols-2">
        {renderButton("google")}
        {renderButton("github")}
      </div>
    </div>
  );
}
