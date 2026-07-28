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
import { getSignUpErrorMessage } from "@/features/auth/lib/auth-errors";
import type { SocialProviderAvailability } from "@/features/auth/server/provider-config";
import { settingsNameSchema } from "@/features/settings/schema";
import { type AuthActions, betterAuthActions } from "./auth-actions";
import { AuthCard, AuthDivider, AuthErrorMessage } from "./auth-card";
import { AuthPasswordInput } from "./auth-password-input";
import { SocialAuthButtons } from "./social-auth-buttons";

export const registerSchema = z
  .object({
    name: settingsNameSchema,
    email: z.email("Please enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password must be 128 characters or fewer."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

type RegisterFormProps = {
  actions?: AuthActions;
  initialOAuthError?: string;
  providers: SocialProviderAvailability;
};

const inputClassName =
  "h-11 rounded-xl border-input/90 bg-background/70 px-3.5 shadow-xs transition-[color,box-shadow,border-color,background-color] placeholder:text-muted-foreground/70 focus-visible:bg-background";

export function RegisterForm({
  actions = betterAuthActions,
  initialOAuthError,
  providers,
}: RegisterFormProps) {
  const [formError, setFormError] = useState<string>();
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(undefined);

    try {
      const result = await actions.signUpEmail({
        name: values.name.trim(),
        email: values.email,
        password: values.password,
        callbackURL: "/dashboard",
      });

      if (result.error) {
        setFormError(getSignUpErrorMessage(result.error));
      }
    } catch (error) {
      setFormError(getSignUpErrorMessage(error));
    }
  };

  const isPending = form.formState.isSubmitting;

  return (
    <AuthCard
      eyebrow="Get started"
      title="Create your NexFlow account"
      description="Turn repetitive work into reliable workflows in just a few minutes."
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
              name="name"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">Name</FormLabel>
                  <FormControl>
                    <Input
                      className={inputClassName}
                      type="text"
                      autoComplete="name"
                      placeholder="Your name"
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
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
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
              name="confirmPassword"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">
                    Confirm Password
                  </FormLabel>
                  <FormControl>
                    <AuthPasswordInput
                      className={inputClassName}
                      label="confirm password"
                      autoComplete="new-password"
                      placeholder="Repeat your password"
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
                Creating account...
              </>
            ) : (
              "Create Account"
            )}
          </Button>

          <AuthDivider />
          <SocialAuthButtons
            actions={actions}
            disabled={isPending}
            initialError={initialOAuthError}
            mode="signup"
            providers={providers}
          />

          <p
            className="text-center text-sm text-muted-foreground"
            data-auth-section="alternate"
          >
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Sign In
            </Link>
          </p>
        </form>
      </Form>
    </AuthCard>
  );
}
