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

const registerSchema = z
  .object({
    email: z.email("Please enter a valid email address"),
    password: z.string().min(1, "Password is required"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    await authClient.signUp.email(
      {
        name: values.email,
        email: values.email,
        password: values.password,
        callbackURL: "/",
      },
      {
        onSuccess: () => {
          router.push("/");
        },
        onError: (ctx) => {
          toast.error(ctx.error.message);
        },
      },
    );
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
                      autoComplete="new-password"
                      placeholder="Create a password"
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
              name="confirmPassword"
              render={({ field }) => (
                <FormItem className="gap-2">
                  <FormLabel className="text-sm font-medium">
                    Confirm password
                  </FormLabel>
                  <FormControl>
                    <Input
                      className="h-11 rounded-xl border-input/90 bg-background/70 px-3.5 shadow-xs transition-[color,box-shadow,border-color,background-color] placeholder:text-muted-foreground/70 focus-visible:bg-background"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Repeat your password"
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
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </Button>

          <AuthDivider />
          <SocialAuthButtons disabled={isPending} />

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Sign in
            </Link>
          </p>
        </form>
      </Form>
    </AuthCard>
  );
}
