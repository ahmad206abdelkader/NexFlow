"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LifeBuoyIcon, MailIcon, SendIcon } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { buildSupportEmailUrl, SUPPORT_EMAIL } from "../lib/support-email";
import { type SupportMessageValues, supportMessageSchema } from "../schema";

type SupportProps = {
  user: {
    name: string;
    email: string;
  };
};

export const Support = ({ user }: SupportProps) => {
  const form = useForm<SupportMessageValues>({
    resolver: zodResolver(supportMessageSchema),
    defaultValues: {
      subject: "",
      message: "",
    },
  });

  const onSubmit = (values: SupportMessageValues) => {
    toast.info("Opening your email app", {
      description: "Review the prepared message, then press Send.",
    });
    window.location.href = buildSupportEmailUrl({ user, ...values });
  };

  return (
    <div className="h-full p-4 md:px-10 md:py-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
        <header>
          <h1 className="text-lg font-semibold md:text-xl">Support</h1>
          <p className="text-xs text-muted-foreground md:text-sm">
            Tell us what you need help with and we will prepare an email for the
            NexFlow support team.
          </p>
        </header>

        <div className="w-full max-w-3xl space-y-6">
          <Card className="shadow-none">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LifeBuoyIcon className="size-5" />
                Contact support
              </CardTitle>
              <CardDescription>
                Your name and account email are included automatically so we can
                identify your account.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form
                  className="space-y-5"
                  onSubmit={form.handleSubmit(onSubmit)}
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormItem>
                      <FormLabel htmlFor="support-name">Name</FormLabel>
                      <FormControl>
                        <Input id="support-name" value={user.name} readOnly />
                      </FormControl>
                    </FormItem>
                    <FormItem>
                      <FormLabel htmlFor="support-email">
                        Account email
                      </FormLabel>
                      <FormControl>
                        <Input
                          id="support-email"
                          type="email"
                          value={user.email}
                          readOnly
                        />
                      </FormControl>
                    </FormItem>
                  </div>

                  <FormField
                    control={form.control}
                    name="subject"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subject</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            autoComplete="off"
                            maxLength={120}
                            placeholder="What can we help you with?"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message</FormLabel>
                        <FormControl>
                          <Textarea
                            {...field}
                            className="min-h-40 resize-y"
                            maxLength={4000}
                            placeholder="Describe your question, feedback, or problem..."
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit">
                    <SendIcon />
                    Send with email app
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <Alert>
            <MailIcon />
            <AlertTitle>Email delivery</AlertTitle>
            <AlertDescription>
              This opens your email app with a message addressed to{" "}
              <a
                className="font-medium text-foreground underline underline-offset-4"
                href={`mailto:${SUPPORT_EMAIL}`}
              >
                {SUPPORT_EMAIL}
              </a>
              . Review the message and press Send in your email app to deliver
              it.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    </div>
  );
};
