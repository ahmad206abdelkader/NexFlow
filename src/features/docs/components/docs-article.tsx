import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CircleAlertIcon,
  InfoIcon,
  LightbulbIcon,
  LinkIcon,
  SparklesIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  type DocArticle,
  type DocBlock,
  type DocCalloutTone,
  docsArticles,
} from "../content";
import { CopyCodeButton } from "./copy-code-button";
import { DocsToc } from "./docs-toc";

const articleHref = (slug: string) =>
  slug === "welcome" ? "/docs" : `/docs/${slug}`;

const keyedFlowSteps = (steps: string[]) => {
  const occurrences = new Map<string, number>();

  return steps.map((label, index) => {
    const occurrence = (occurrences.get(label) ?? 0) + 1;
    occurrences.set(label, occurrence);

    return {
      key: `${label}-${occurrence}`,
      label,
      isLast: index === steps.length - 1,
    };
  });
};

const inlineContent = (text: string): ReactNode[] => {
  let offset = 0;
  return text.split(/(`[^`]+`)/u).map((part) => {
    const key = `${offset}-${part}`;
    offset += part.length;
    return part.startsWith("`") && part.endsWith("`") ? (
      <code
        key={key}
        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.88em] text-foreground"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={key}>{part}</span>
    );
  });
};

const calloutDetails: Record<
  DocCalloutTone,
  { label: string; icon: typeof InfoIcon; className: string }
> = {
  note: {
    label: "Note",
    icon: InfoIcon,
    className:
      "border-blue-500/30 bg-blue-500/5 text-blue-950 dark:text-blue-100",
  },
  tip: {
    label: "Tip",
    icon: LightbulbIcon,
    className:
      "border-emerald-500/30 bg-emerald-500/5 text-emerald-950 dark:text-emerald-100",
  },
  warning: {
    label: "Warning",
    icon: CircleAlertIcon,
    className:
      "border-amber-500/35 bg-amber-500/8 text-amber-950 dark:text-amber-100",
  },
  "coming-soon": {
    label: "Coming Soon",
    icon: SparklesIcon,
    className: "border-primary/30 bg-primary/5 text-foreground",
  },
};

function Callout({
  tone,
  title,
  text,
}: {
  tone: DocCalloutTone;
  title?: string;
  text: string;
}) {
  const details = calloutDetails[tone];
  const Icon = details.icon;
  return (
    <div className={cn("rounded-lg border p-4", details.className)}>
      <div className="flex gap-3">
        <Icon className="mt-0.5 size-5 shrink-0" />
        <div className="min-w-0">
          <p className="mb-1 text-sm font-semibold">{title ?? details.label}</p>
          <p className="text-sm leading-6 opacity-90">{inlineContent(text)}</p>
        </div>
      </div>
    </div>
  );
}

function DocBlockView({ block }: { block: DocBlock }) {
  switch (block.type) {
    case "paragraph":
      return (
        <p className="text-[15px] leading-7 text-muted-foreground">
          {inlineContent(block.text)}
        </p>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List
          className={cn(
            "space-y-2 pl-6 text-[15px] leading-7 text-muted-foreground marker:text-primary",
            block.ordered ? "list-decimal" : "list-disc",
          )}
        >
          {block.items.map((item) => (
            <li key={item}>{inlineContent(item)}</li>
          ))}
        </List>
      );
    }
    case "code":
      return (
        <div className="overflow-hidden rounded-lg border bg-muted/50">
          <div className="flex items-center justify-between border-b px-3 py-1.5">
            <span className="font-mono text-[11px] text-muted-foreground">
              {block.language ?? "text"}
            </span>
            <CopyCodeButton value={block.code} />
          </div>
          <pre className="overflow-x-auto p-4 text-[13px] leading-6">
            <code>{block.code}</code>
          </pre>
        </div>
      );
    case "callout":
      return (
        <Callout tone={block.tone} title={block.title} text={block.text} />
      );
    case "note":
    case "tip":
    case "warning":
    case "coming-soon":
      return (
        <Callout tone={block.type} title={block.title} text={block.text} />
      );
    case "flow":
      return (
        <div className="flex flex-col items-stretch gap-2 rounded-xl border bg-muted/20 p-4 sm:flex-row sm:items-center sm:justify-center">
          {keyedFlowSteps(block.steps).map((step) => (
            <div key={step.key} className="contents">
              <div className="rounded-lg border bg-background px-4 py-3 text-center text-sm font-medium shadow-xs">
                {inlineContent(step.label)}
              </div>
              {!step.isLast && (
                <>
                  <ArrowDownIcon className="mx-auto size-4 shrink-0 text-primary sm:hidden" />
                  <ArrowRightIcon className="hidden size-4 shrink-0 text-primary sm:block" />
                </>
              )}
            </div>
          ))}
        </div>
      );
    case "table":
      return (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                {block.columns.map((column) => (
                  <th key={column} className="border-b px-4 py-3 font-semibold">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")} className="border-b last:border-0">
                  {block.columns.map((column) => {
                    const cell = row[block.columns.indexOf(column)] ?? "";
                    return (
                      <td
                        key={column}
                        className="px-4 py-3 align-top leading-6 text-muted-foreground first:font-medium first:text-foreground"
                      >
                        {inlineContent(cell)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "cards":
      return (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {block.items.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border bg-card p-4 shadow-xs"
            >
              <p className="mb-1 font-medium">{item.title}</p>
              <p className="text-sm leading-6 text-muted-foreground">
                {inlineContent(item.text)}
              </p>
            </div>
          ))}
        </div>
      );
  }
}

export function DocsArticle({ article }: { article: DocArticle }) {
  const index = docsArticles.findIndex(
    (candidate) => candidate.slug === article.slug,
  );
  const previous = index > 0 ? docsArticles[index - 1] : undefined;
  const next =
    index < docsArticles.length - 1 ? docsArticles[index + 1] : undefined;

  return (
    <div className="min-h-[calc(100svh-4rem)] w-screen max-w-[100vw] min-w-0 lg:w-full lg:max-w-full xl:grid xl:grid-cols-[minmax(0,820px)_220px] xl:justify-center xl:gap-14">
      <article className="w-screen max-w-[100vw] min-w-0 overflow-x-clip px-5 py-8 sm:px-8 sm:py-12 lg:w-full lg:max-w-full lg:px-10 xl:px-0">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-2 text-xs text-muted-foreground"
        >
          <Link href="/docs" className="hover:text-foreground">
            Docs
          </Link>
          <span aria-hidden="true">/</span>
          <span>{article.group}</span>
          <span aria-hidden="true">/</span>
          <span className="truncate text-foreground">{article.title}</span>
        </nav>

        <header className="mb-8 border-b pb-8">
          <Badge variant="secondary" className="mb-4">
            {article.group}
          </Badge>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {article.title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
            {article.description}
          </p>
        </header>

        <details className="mb-8 rounded-lg border p-4 xl:hidden">
          <summary className="font-medium">On this page</summary>
          <ul className="mt-3 space-y-2 pl-4 text-sm text-muted-foreground">
            {article.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="hover:text-primary">
                  {section.title}
                </a>
              </li>
            ))}
          </ul>
        </details>

        <div className="space-y-12">
          {article.sections.map((section) => (
            <section
              key={section.id}
              aria-labelledby={section.id}
              className="space-y-5"
            >
              <h2
                id={section.id}
                className="group flex min-w-0 scroll-mt-24 items-start gap-2 text-2xl font-semibold tracking-tight"
              >
                <a
                  href={`#${section.id}`}
                  className="min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {section.title}
                </a>
                <LinkIcon className="mt-1.5 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" />
              </h2>
              {section.blocks.map((block, blockIndex) => (
                <DocBlockView
                  key={`${section.id}-${block.type}-${blockIndex}`}
                  block={block}
                />
              ))}
            </section>
          ))}
        </div>

        <nav
          aria-label="Article pagination"
          className="mt-16 grid gap-3 border-t pt-8 sm:grid-cols-2"
        >
          {previous ? (
            <Link
              href={articleHref(previous.slug)}
              className="group rounded-lg border p-4 transition-colors hover:bg-accent/40"
            >
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <ArrowLeftIcon className="size-3" /> Previous
              </span>
              <span className="mt-1 block font-medium group-hover:text-primary">
                {previous.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={articleHref(next.slug)}
              className="group rounded-lg border p-4 text-right transition-colors hover:bg-accent/40"
            >
              <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                Next <ArrowRightIcon className="size-3" />
              </span>
              <span className="mt-1 block font-medium group-hover:text-primary">
                {next.title}
              </span>
            </Link>
          )}
        </nav>
      </article>

      <aside className="hidden border-l xl:block">
        <div className="sticky top-16 max-h-[calc(100svh-4rem)] overflow-y-auto px-6 py-12">
          <DocsToc sections={article.sections} />
        </div>
      </aside>
    </div>
  );
}
