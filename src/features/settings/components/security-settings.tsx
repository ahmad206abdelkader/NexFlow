"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRoundIcon, ShieldAlertIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { authClient } from "@/lib/auth-client";
import { useSuspenseSettings } from "../hooks/use-settings";
import { changeSettingsPassword } from "../lib/client-actions";
import { type SettingsPasswordValues, settingsPasswordSchema } from "../schema";
import { PasswordInput } from "./password-input";

const emptyPasswordValues: SettingsPasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export const SecuritySettings = () => {
  const { data } = useSuspenseSettings();
  const form = useForm<SettingsPasswordValues>({
    resolver: zodResolver(settingsPasswordSchema),
    defaultValues: emptyPasswordValues,
  });

  if (!data.availability.connectedAccounts) {
    return (
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Security</CardTitle>
          <CardDescription>
            Manage your authentication security.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <ShieldAlertIcon />
            <AlertTitle>Authentication details unavailable</AlertTitle>
            <AlertDescription>
              Nexflow could not verify your connected login method. Refresh the
              page or sign in again before changing security settings.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (!data.capabilities.passwordAuthentication) {
    return (
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Security</CardTitle>
          <CardDescription>
            Manage your authentication security.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <ShieldAlertIcon />
            <AlertTitle>Password management unavailable</AlertTitle>
            <AlertDescription>
              This account does not have an email/password login method. Manage
              authentication with its connected provider.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const onSubmit = async (values: SettingsPasswordValues) => {
    try {
      const clearedValues = await changeSettingsPassword(values, (input) =>
        authClient.changePassword(input),
      );
      form.reset(clearedValues);
      toast.success("Password changed");
    } catch {
      form.setError("root", {
        message:
          "Unable to change your password. Check your current password and try again.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>
            Use at least 8 characters. Your current session will remain active.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
              <FormField
                control={form.control}
                name="currentPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Current password</FormLabel>
                    <FormControl>
                      <PasswordInput
                        {...field}
                        aria-label="current password"
                        autoComplete="current-password"
                        disabled={form.formState.isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="newPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New password</FormLabel>
                    <FormControl>
                      <PasswordInput
                        {...field}
                        aria-label="new password"
                        autoComplete="new-password"
                        disabled={form.formState.isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirm new password</FormLabel>
                    <FormControl>
                      <PasswordInput
                        {...field}
                        aria-label="confirm new password"
                        autoComplete="new-password"
                        disabled={form.formState.isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={form.formState.isSubmitting}>
                <KeyRoundIcon />
                {form.formState.isSubmitting
                  ? "Changing password..."
                  : "Change password"}
              </Button>
              {form.formState.errors.root?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {form.formState.errors.root.message}
                </p>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>

      {!data.capabilities.passwordReset && (
        <Alert>
          <ShieldAlertIcon />
          <AlertTitle>Password recovery is not configured</AlertTitle>
          <AlertDescription>
            No password-reset email flow exists yet, so Settings does not link
            to a non-functional recovery page.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};
