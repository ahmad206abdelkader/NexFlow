"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useSuspenseExecution } from "../hooks/use-executions";
import {
  executionNodeTypeLabel,
  formatExecutionDuration,
  formatExecutionTimestamp,
  shortenExecutionId,
} from "../lib/presentation";
import { ExecutionStatusBadge } from "./status-badge";

export const ExecutionDetail = ({ id }: { id: string }) => {
  const { data: execution } = useSuspenseExecution(id);

  return (
    <div className="p-4 md:px-10 md:py-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <Button variant="ghost" className="self-start" asChild>
          <Link href="/executions">
            <ArrowLeftIcon />
            Executions
          </Link>
        </Button>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-xl font-semibold">{execution.workflowName}</h1>
            <p className="font-mono text-xs text-muted-foreground">
              Execution {shortenExecutionId(execution.id)}
            </p>
          </div>
          <ExecutionStatusBadge status={execution.status} />
        </div>

        <Card className="gap-4 py-5 shadow-none">
          <CardHeader className="px-5">
            <CardTitle className="text-base">Execution summary</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 px-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <SummaryField
              label="Trigger"
              value={executionNodeTypeLabel(execution.triggerNodeType)}
            />
            <SummaryField
              label="Created"
              value={formatExecutionTimestamp(execution.createdAt)}
            />
            <SummaryField
              label="Started"
              value={formatExecutionTimestamp(execution.startedAt)}
            />
            <SummaryField
              label="Completed"
              value={formatExecutionTimestamp(execution.completedAt)}
            />
            <SummaryField
              label="Duration"
              value={formatExecutionDuration(
                execution.startedAt,
                execution.completedAt,
              )}
            />
            <SummaryField label="Workflow" value={execution.workflowName} />
            <SummaryField
              label="Execution ID"
              value={execution.id}
              mono
              className="sm:col-span-2"
            />
          </CardContent>
          {execution.error && (
            <CardContent className="px-5">
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {execution.error}
              </div>
            </CardContent>
          )}
        </Card>

        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-semibold">Node execution history</h2>
            <p className="text-sm text-muted-foreground">
              Durable node states in execution order
            </p>
          </div>

          {execution.nodeExecutions.length === 0 ? (
            <Card className="py-8 text-center text-sm text-muted-foreground shadow-none">
              No node executions have been recorded yet.
            </Card>
          ) : (
            <div className="flex flex-col gap-3">
              {execution.nodeExecutions.map((node, index) => (
                <Card key={node.id} className="gap-4 py-5 shadow-none">
                  <CardHeader className="flex-row items-start justify-between px-5">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">
                          {node.nodeName ??
                            executionNodeTypeLabel(node.nodeType)}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                          {executionNodeTypeLabel(node.nodeType)} ·{" "}
                          <span className="font-mono">
                            {shortenExecutionId(node.nodeId)}
                          </span>
                        </p>
                      </div>
                    </div>
                    <ExecutionStatusBadge status={node.status} />
                  </CardHeader>
                  <CardContent className="grid gap-3 px-5 text-xs sm:grid-cols-3">
                    <SummaryField
                      label="Started"
                      value={formatExecutionTimestamp(node.startedAt)}
                    />
                    <SummaryField
                      label="Completed"
                      value={formatExecutionTimestamp(node.completedAt)}
                    />
                    <SummaryField
                      label="Duration"
                      value={formatExecutionDuration(
                        node.startedAt,
                        node.completedAt,
                      )}
                    />
                  </CardContent>
                  {(node.error || node.resultSummary) && <Separator />}
                  {node.error && (
                    <CardContent className="px-5">
                      <div
                        role="alert"
                        className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
                      >
                        {node.error}
                      </div>
                    </CardContent>
                  )}
                  {node.resultSummary && (
                    <CardContent className="px-5">
                      <p className="mb-2 text-xs font-medium">
                        Safe result summary
                      </p>
                      <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
                        {JSON.stringify(node.resultSummary, null, 2)}
                      </pre>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const SummaryField = ({
  label,
  value,
  mono = false,
  className,
}: {
  label: string;
  value: string;
  mono?: boolean;
  className?: string;
}) => (
  <div className={className}>
    <span className="block text-xs font-medium text-muted-foreground">
      {label}
    </span>
    <span className={mono ? "break-all font-mono text-xs" : ""}>{value}</span>
  </div>
);
