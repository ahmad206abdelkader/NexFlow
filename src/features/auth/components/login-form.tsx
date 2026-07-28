"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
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
import { authClient } from "@/lib/auth-client";
import { AuthCard, AuthDivider, SocialAuthButtons } from "./auth-card";

const loginSchema = z.object({
  email: z.email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    await authClient.signIn.email(
      {
        email: values.email,
        password: values.password,
        callbackURL: "/",
      },
      {
        onSuccess: () => {
          router.push("/");
        },
        onError: (cxs) => {
          toast.error(cxs.error.message);
        },
      },
    );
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
        >
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">
                    Email address
                  </FormLabel>
                  <FormControl>
                    <Input
                      className="h-11 rounded-xl border-input/90 bg-background/70 px-3.5 shadow-xs transition-[color,box-shadow,border-color,background-color] placeholder:text-muted-foreground/70 focus-visible:bg-background"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="you@company.com"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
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
                    <Input
                      className="h-11 rounded-xl border-input/90 bg-background/70 px-3.5 shadow-xs transition-[color,box-shadow,border-color,background-color] placeholder:text-muted-foreground/70 focus-visible:bg-background"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-xs" />
                </FormItem>
              )}
            />
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-11 w-full rounded-xl shadow-[0_8px_24px_-10px_color-mix(in_oklch,var(--primary)_80%,transparent)] transition-[background-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_color-mix(in_oklch,var(--primary)_85%,transparent)]"
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Spinner />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>

          <AuthDivider />
          <SocialAuthButtons disabled={isPending} />

          <p className="text-center text-sm text-muted-foreground">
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
