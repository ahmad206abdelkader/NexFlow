"use client";

import { RefreshCwIcon, WorkflowIcon } from "lucide-react";
import Link from "next/link";
import {
  EmptyView,
  EntityContainer,
  EntityList,
  EntityPagination,
  EntitySearch,
  ErrorView,
  LoadingView,
} from "@/components/entity-components";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAGINATION } from "@/config/constants";
import { UseEntitySearch } from "@/hooks/use-entity-search";
import { cn } from "@/lib/utils";
import {
  useRefreshExecutions,
  useSuspenseExecutions,
  useSuspenseExecutionWorkflowOptions,
} from "../hooks/use-executions";
import { useExecutionsParams } from "../hooks/use-executions-params";
import {
  executionNodeTypeLabel,
  formatExecutionDuration,
  formatExecutionTimestamp,
  shortenExecutionId,
} from "../lib/presentation";
import { executionStatuses } from "../schema";
import { ExecutionStatusBadge } from "./status-badge";

export const ExecutionsHeader = () => {
  const { refresh, isRefreshing } = useRefreshExecutions();

  return (
    <div className="flex flex-row items-center justify-between gap-4">
      <div className="flex flex-col">
        <h1 className="text-lg font-semibold md:text-xl">Executions</h1>
        <p className="text-xs text-muted-foreground md:text-sm">
          Inspect durable workflow and node execution history
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isRefreshing}
        onClick={() => void refresh()}
      >
        <RefreshCwIcon className={cn(isRefreshing && "animate-spin")} />
        Refresh
      </Button>
    </div>
  );
};

export const ExecutionsFilters = () => {
  const [params, setParams] = useExecutionsParams();
  const workflows = useSuspenseExecutionWorkflowOptions();
  const { searchValue, onSearchChange } = UseEntitySearch({
    params,
    setParams,
  });

  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center">
      <EntitySearch
        value={searchValue}
        onChange={onSearchChange}
        placeholder="Search workflow names"
      />
      <Select
        value={params.status}
        onValueChange={(status) =>
          void setParams({
            ...params,
            status: status as typeof params.status,
            page: PAGINATION.DEFAULT_PAGE,
          })
        }
      >
        <SelectTrigger aria-label="Filter by status" className="w-full md:w-44">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All statuses</SelectItem>
          {executionStatuses.map((status) => (
            <SelectItem key={status} value={status}>
              {status}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={params.workflowId || "ALL"}
        onValueChange={(workflowId) =>
          void setParams({
            ...params,
            workflowId: workflowId === "ALL" ? "" : workflowId,
            page: PAGINATION.DEFAULT_PAGE,
          })
        }
      >
        <SelectTrigger
          aria-label="Filter by workflow"
          className="w-full md:w-60"
        >
          <SelectValue placeholder="All workflows" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">All workflows</SelectItem>
          {workflows.data.map((workflow) => (
            <SelectItem key={workflow.id} value={workflow.id}>
              {workflow.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

type ExecutionItemData = ReturnType<
  typeof useSuspenseExecutions
>["data"]["items"][number];

export const ExecutionItem = ({
  execution,
}: {
  execution: ExecutionItemData;
}) => (
  <Link
    href={`/executions/${execution.id}`}
    className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
  >
    <Card className="gap-4 py-5 shadow-none transition-colors hover:bg-accent/40">
      <CardHeader className="gap-1 px-5">
        <div className="flex min-w-0 items-center gap-2">
          <WorkflowIcon className="size-4 shrink-0 text-muted-foreground" />
          <CardTitle className="truncate text-base">
            {execution.workflowName}
          </CardTitle>
        </div>
        <CardDescription className="font-mono text-xs">
          {shortenExecutionId(execution.id)}
        </CardDescription>
        <CardAction>
          <ExecutionStatusBadge status={execution.status} />
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-3 px-5 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="block font-medium text-foreground">Trigger</span>
          {executionNodeTypeLabel(execution.triggerNodeType)}
        </div>
        <div>
          <span className="block font-medium text-foreground">Created</span>
          <time dateTime={new Date(execution.createdAt).toISOString()}>
            {formatExecutionTimestamp(execution.createdAt)}
          </time>
        </div>
        <div>
          <span className="block font-medium text-foreground">Started</span>
          {execution.startedAt
            ? formatExecutionTimestamp(execution.startedAt)
            : "Not started"}
        </div>
        <div>
          <span className="block font-medium text-foreground">Duration</span>
          {formatExecutionDuration(execution.startedAt, execution.completedAt)}
        </div>
        {execution.completedAt && (
          <div className="sm:col-span-2 lg:col-span-4">
            <span className="font-medium text-foreground">Completed: </span>
            {formatExecutionTimestamp(execution.completedAt)}
          </div>
        )}
        {execution.error && (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-destructive sm:col-span-2 lg:col-span-4"
          >
            {execution.error}
          </div>
        )}
      </CardContent>
    </Card>
  </Link>
);

export const ExecutionsEmpty = () => (
  <EmptyView message="No executions match the current search and filters. Run a workflow to create durable execution history." />
);

export const ExecutionsList = () => {
  const executions = useSuspenseExecutions();
  return (
    <EntityList
      items={executions.data.items}
      getKey={(execution) => execution.id}
      renderItem={(execution) => <ExecutionItem execution={execution} />}
      emptyView={<ExecutionsEmpty />}
    />
  );
};

export const ExecutionsPagination = () => {
  const executions = useSuspenseExecutions();
  const [params, setParams] = useExecutionsParams();

  return (
    <EntityPagination
      disabled={executions.isFetching}
      totalPages={executions.data.totalPages}
      page={executions.data.page}
      onPageChange={(page) => void setParams({ ...params, page })}
    />
  );
};

export const ExecutionsContainer = () => (
  <EntityContainer
    header={<ExecutionsHeader />}
    search={<ExecutionsFilters />}
    pagination={<ExecutionsPagination />}
  >
    <ExecutionsList />
  </EntityContainer>
);

export const ExecutionsLoading = () => (
  <LoadingView message="Loading executions..." />
);

export const ExecutionsError = () => (
  <ErrorView message="Error loading executions" />
);
