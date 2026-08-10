import type { Metadata } from "next";
import { DocsShell } from "@/features/docs/components/docs-shell";

export const metadata: Metadata = {
  title: {
    default: "NexFlow Documentation",
    template: "%s | NexFlow Docs",
  },
  description:
    "Learn how to build workflows, configure integrations, manage credentials, and troubleshoot NexFlow.",
};

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DocsShell>{children}</DocsShell>;
}
