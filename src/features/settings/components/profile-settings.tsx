"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarIcon, InfoIcon, MailIcon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { useTRPC } from "@/trpc/client";
import { useSuspenseSettings } from "../hooks/use-settings";
import { saveSettingsProfile } from "../lib/client-actions";
import { formatSettingsDate, getUserInitials } from "../lib/presentation";
import { type SettingsProfileValues, settingsProfileSchema } from "../schema";

export const ProfileSettings = () => {
  const { data } = useSuspenseSettings();
  const session = authClient.useSession();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const form = useForm<SettingsProfileValues>({
    resolver: zodResolver(settingsProfileSchema),
    defaultValues: { name: data.user.name },
  });
  const name = useWatch({ control: form.control, name: "name" });
  const normalizedName = name.trim();
  const unchanged = normalizedName === data.user.name;

  const onSubmit = async (values: SettingsProfileValues) => {
    try {
      const updated = await saveSettingsProfile(values, {
        updateUser: (input) => authClient.updateUser(input),
        refreshSession: () => session.refetch(),
        refreshSettings: () =>
          queryClient.invalidateQueries(
            trpc.settings.getOverview.queryFilter(),
          ),
      });
      form.reset(updated);
      toast.success("Profile updated");
    } catch {
      form.setError("root", {
        message: "Unable to update your profile. Please try again.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            Update how your name appears throughout Nexflow.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4 rounded-lg border bg-muted/30 p-4">
            <Avatar className="size-14">
              {data.user.image && (
                <AvatarImage src={data.user.image} alt={data.user.name} />
              )}
              <AvatarFallback className="text-base font-medium">
                {getUserInitials(data.user.name, data.user.email)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-medium">{data.user.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {data.user.email}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Avatar changes are unavailable because no upload provider is
                configured.
              </p>
            </div>
          </div>

          <Form {...form}>
            <form className="space-y-5" onSubmit={form.handleSubmit(onSubmit)}>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display name</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        autoComplete="name"
                        maxLength={80}
                        disabled={form.formState.isSubmitting}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormItem>
                <FormLabel htmlFor="settings-email">Email</FormLabel>
                <FormControl>
                  <div className="relative">
                    <MailIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="settings-email"
                      value={data.user.email}
                      type="email"
                      autoComplete="email"
                      readOnly
                      className="pl-9"
                    />
                  </div>
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  Email changes are unavailable until a verified email-change
                  delivery flow is configured.
                </p>
              </FormItem>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  disabled={unchanged || form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? "Saving..." : "Save changes"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={unchanged || form.formState.isSubmitting}
                  onClick={() => form.reset({ name: data.user.name })}
                >
                  Reset
                </Button>
              </div>
              {form.formState.errors.root?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {form.formState.errors.root.message}
                </p>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>

      <Alert>
        <CalendarIcon />
        <AlertTitle>Account created</AlertTitle>
        <AlertDescription>
          {formatSettingsDate(data.user.createdAt)}
        </AlertDescription>
      </Alert>

      <Alert>
        <InfoIcon />
        <AlertTitle>Email changes are read-only</AlertTitle>
        <AlertDescription>
          Nexflow does not currently have Better Auth email verification or
          change-email delivery configured, so your confirmed sign-in address is
          protected from direct updates.
        </AlertDescription>
      </Alert>
    </div>
  );
};
