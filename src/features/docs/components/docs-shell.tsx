"use client";

import { BookOpenIcon, MenuIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ThemeLogo } from "@/components/theme-logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { docsArticles, docsGroups } from "../content";
import { DocsSearch } from "./docs-search";

const articleHref = (slug: string) =>
  slug === "welcome" ? "/docs" : `/docs/${slug}`;

function DocsNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Documentation">
      {docsGroups.map((group) => (
        <div key={group} className="mb-7">
          <h2 className="mb-2 px-3 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            {group}
          </h2>
          <ul className="space-y-0.5">
            {docsArticles
              .filter((article) => article.group === group)
              .map((article) => {
                const href = articleHref(article.slug);
                const active = pathname === href;
                return (
                  <li key={article.slug}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "block rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "bg-primary/10 font-medium text-primary"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                      )}
                      onClick={onNavigate}
                    >
                      {article.title}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function DocsShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-svh overflow-x-clip bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 w-screen max-w-none items-center gap-3 px-4 sm:px-6 lg:w-full lg:max-w-[1500px]">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                size="icon"
                variant="ghost"
                className="lg:hidden"
                aria-label="Open documentation navigation"
              >
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(88vw,320px)] p-0">
              <SheetHeader className="border-b px-5 py-5 text-left">
                <SheetTitle className="flex items-center gap-2">
                  <BookOpenIcon className="size-5 text-primary" />
                  Documentation
                </SheetTitle>
                <SheetDescription>
                  Browse the NexFlow user guide.
                </SheetDescription>
              </SheetHeader>
              <div className="overflow-y-auto px-3 py-5">
                <DocsNavigation onNavigate={() => setMobileOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>

          <Link
            href="/docs"
            className="flex shrink-0 items-center gap-2 rounded-md font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ThemeLogo alt="NexFlow" width={26} height={26} />
            <span className="hidden sm:inline">NexFlow</span>
            <span className="hidden font-normal text-muted-foreground sm:inline">
              Docs
            </span>
          </Link>

          <div className="mx-auto min-w-0 max-w-md flex-1">
            <DocsSearch />
          </div>

          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-screen max-w-none lg:grid lg:w-full lg:max-w-[1500px] lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden border-r lg:block">
          <div className="sticky top-16 h-[calc(100svh-4rem)] overflow-y-auto px-4 py-7">
            <DocsNavigation />
          </div>
        </aside>
        <main
          id="main-content"
          className="w-screen min-w-0 max-w-[100vw] overflow-x-clip lg:w-auto lg:max-w-full"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
