import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface AuthCardProps {
  children: React.ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}

export function AuthCard({
  children,
  description,
  eyebrow,
  title,
}: AuthCardProps) {
  return (
    <Card className="relative gap-0 overflow-hidden rounded-3xl border-border/70 bg-card/90 py-0 shadow-[0_24px_80px_-28px_color-mix(in_oklch,var(--foreground)_28%,transparent),0_2px_8px_-2px_color-mix(in_oklch,var(--foreground)_12%,transparent)] backdrop-blur-xl">
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-primary/40 via-primary to-primary/40"
      />
      <CardHeader className="gap-3 px-6 pt-8 pb-7 text-center sm:px-9 sm:pt-9">
        <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          {eyebrow}
        </p>
        <CardTitle className="text-2xl leading-tight font-semibold tracking-tight sm:text-[1.75rem]">
          {title}
        </CardTitle>
        <CardDescription className="mx-auto max-w-sm text-[0.9375rem] leading-6">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-6 pb-7 sm:px-9 sm:pb-9">
        {children}
      </CardContent>
    </Card>
  );
}

export function AuthDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <div className="h-px flex-1 bg-border" />
      <span className="text-xs font-medium text-muted-foreground">
        or continue with
      </span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

export function SocialAuthButtons({ disabled }: { disabled: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Button
        variant="outline"
        className="h-11 rounded-xl border-border/80 bg-background/70 shadow-xs transition-[background-color,border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-background hover:shadow-sm"
        type="button"
        disabled={disabled}
      >
        <Image
          alt=""
          aria-hidden="true"
          className="dark:invert"
          src="/logos/github.svg"
          width={18}
          height={18}
        />
        Continue with GitHub
      </Button>
      <Button
        variant="outline"
        className="h-11 rounded-xl border-border/80 bg-background/70 shadow-xs transition-[background-color,border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-foreground/20 hover:bg-background hover:shadow-sm"
        type="button"
        disabled={disabled}
      >
        <Image
          alt=""
          aria-hidden="true"
          src="/logos/google.svg"
          width={18}
          height={18}
        />
        Continue with Google
      </Button>
    </div>
  );
}
