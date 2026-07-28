"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { getSignInErrorMessage } from "@/features/auth/lib/auth-errors";
import type { SocialProviderAvailability } from "@/features/auth/server/provider-config";
import { type AuthActions, betterAuthActions } from "./auth-actions";
import { AuthCard, AuthDivider, AuthErrorMessage } from "./auth-card";
import { AuthPasswordInput } from "./auth-password-input";
import { SocialAuthButtons } from "./social-auth-buttons";

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

type LoginFormProps = {
  actions?: AuthActions;
  initialOAuthError?: string;
  providers: SocialProviderAvailability;
};

const inputClassName =
  "h-11 rounded-xl border-input/90 bg-background/70 px-3.5 shadow-xs transition-[color,box-shadow,border-color,background-color] placeholder:text-muted-foreground/70 focus-visible:bg-background";

export function LoginForm({
  actions = betterAuthActions,
  initialOAuthError,
  providers,
}: LoginFormProps) {
  const [formError, setFormError] = useState<string>();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(undefined);

    try {
      const result = await actions.signInEmail({
        email: values.email,
        password: values.password,
        callbackURL: "/dashboard",
      });

      if (result.error) {
        setFormError(getSignInErrorMessage());
      }
    } catch {
      setFormError(getSignInErrorMessage());
    }
  };

  const isPending = form.formState.isSubmitting;

  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Sign in to NexFlow"
      description="Pick up where you left off and keep your workflows moving."
    >
      <Form {...form}>
        <form
          className="space-y-6"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          aria-busy={isPending}
        >
          <div className="space-y-4" data-auth-section="credentials">
            <AuthErrorMessage message={formError} />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">Email</FormLabel>
                  <FormControl>
                    <Input
                      className={inputClassName}
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@company.com"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" role="alert" />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">
                    Password
                  </FormLabel>
                  <FormControl>
                    <AuthPasswordInput
                      className={inputClassName}
                      label="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" role="alert" />
                </FormItem>
              )}
            />
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full rounded-xl shadow-[0_8px_24px_-10px_color-mix(in_oklch,var(--primary)_80%,transparent)] transition-[background-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_color-mix(in_oklch,var(--primary)_85%,transparent)] motion-reduce:transform-none"
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Spinner />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </Button>

          <AuthDivider />
          <SocialAuthButtons
            actions={actions}
            disabled={isPending}
            initialError={initialOAuthError}
            mode="login"
            providers={providers}
          />

          <p
            className="text-center text-sm text-muted-foreground"
            data-auth-section="alternate"
          >
            New to NexFlow?{" "}
            <Link
              href="/signup"
              className="font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Create an account
            </Link>
          </p>
        </form>
      </Form>
    </AuthCard>
  );
}
