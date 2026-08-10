"use client";

import { BookOpenIcon, SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { docsSearchEntries } from "../content";

const resultHref = (result: (typeof docsSearchEntries)[number]) => {
  const articlePath =
    result.articleSlug === "welcome" ? "/docs" : `/docs/${result.articleSlug}`;
  return result.sectionId ? `${articlePath}#${result.sectionId}` : articlePath;
};

export function DocsSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      } else if (event.key === "/" && !isTyping) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } else {
      setQuery("");
    }
  }, [open]);

  const results = useMemo(() => {
    const terms = query.toLowerCase().trim().split(/\s+/u).filter(Boolean);
    if (terms.length === 0) return docsSearchEntries.slice(0, 8);

    return docsSearchEntries
      .flatMap((entry) => {
        const haystack = entry.text.toLowerCase();
        if (!terms.every((term) => haystack.includes(term))) return [];
        const title =
          `${entry.articleTitle} ${entry.sectionTitle}`.toLowerCase();
        const score = terms.reduce(
          (total, term) => total + (title.includes(term) ? 2 : 1),
          0,
        );
        return [{ entry, score }];
      })
      .sort((left, right) => right.score - left.score)
      .slice(0, 10)
      .map(({ entry }) => entry);
  }, [query]);

  const navigate = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        className="flex h-9 w-full max-w-md items-center gap-2 overflow-hidden rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground shadow-xs transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => setOpen(true)}
      >
        <SearchIcon className="size-4" />
        <span className="min-w-0 truncate">
          <span className="hidden sm:inline">Search documentation...</span>
          <span className="sm:hidden">Search</span>
        </span>
        <kbd className="ml-auto hidden rounded border bg-background px-1.5 py-0.5 font-mono text-[10px] sm:inline">
          ⌘ K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-[12%] max-h-[78svh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Search documentation</DialogTitle>
            <DialogDescription>
              Search NexFlow article titles, sections, keywords, and content.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-3 border-b px-4">
            <SearchIcon className="size-5 shrink-0 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={query}
              className="h-14 border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0"
              placeholder="Search NexFlow documentation"
              aria-label="Search documentation"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="max-h-[60svh] overflow-y-auto p-2">
            {results.length === 0 ? (
              <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
                <BookOpenIcon className="size-6 text-muted-foreground" />
                <p className="font-medium">No documentation found</p>
                <p className="text-sm text-muted-foreground">
                  Try a node name, integration, screen, or error message.
                </p>
              </div>
            ) : (
              <ul aria-label="Documentation search results">
                {results.map((result) => {
                  const href = resultHref(result);
                  return (
                    <li key={`${href}-${result.sectionTitle}`}>
                      <button
                        type="button"
                        className="flex w-full flex-col rounded-md px-3 py-3 text-left outline-none hover:bg-accent focus-visible:bg-accent"
                        onClick={() => navigate(href)}
                      >
                        <span className="text-xs font-medium text-primary">
                          {result.articleTitle}
                        </span>
                        <span className="text-sm font-medium">
                          {result.sectionTitle}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
