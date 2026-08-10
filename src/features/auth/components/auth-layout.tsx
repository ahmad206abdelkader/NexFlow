import { BookOpenIcon } from "lucide-react";
import Link from "next/link";
import { ThemeLogo } from "@/components/theme-logo";
import { AuthFlowBackground } from "./auth-flow-background";

export const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="relative min-h-svh overflow-hidden bg-background">
      <AuthFlowBackground />

      <div className="relative z-10 mx-auto flex min-h-svh w-full max-w-7xl flex-col px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <nav className="flex justify-end" aria-label="Public navigation">
          <Link
            href="/docs"
            className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-background/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BookOpenIcon className="size-4" />
            Docs
          </Link>
        </nav>
        <div
          className="flex flex-1 flex-col items-center justify-center py-8 sm:py-10"
          data-auth-layout="nexflow"
        >
          <Link
            href="/"
            className="group mb-6 flex items-center gap-2.5 rounded-xl px-2 py-1 font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
            aria-label="NexFlow home"
          >
            <span className="flex size-10 items-center justify-center rounded-xl border border-border/70 bg-card/80 shadow-sm backdrop-blur-sm transition-transform group-hover:scale-[1.03] motion-reduce:transform-none">
              <ThemeLogo alt="" width={28} height={28} />
            </span>
            <span className="text-xl">NexFlow</span>
          </Link>

          <div className="auth-card-enter w-full max-w-[460px]">{children}</div>
        </div>

        <p className="pb-1 text-center text-xs text-muted-foreground/80">
          Build. Connect. Let your work flow.
        </p>
      </div>
    </main>
  );
};
