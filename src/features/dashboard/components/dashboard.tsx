"use client";

import { formatDistanceToNow } from "date-fns";
import {
  ActivityIcon,
  ArrowRightIcon,
  CircleCheckBigIcon,
  CircleXIcon,
  Clock3Icon,
  LayoutDashboardIcon,
  WorkflowIcon,
} from "lucide-react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorView } from "@/components/entity-components";
import { Badge } from "@/components/ui/badge";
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
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { ExecutionStatusBadge } from "@/features/executions/history/components/status-badge";
import {
  formatExecutionDuration,
  formatExecutionTimestamp,
} from "@/features/executions/history/lib/presentation";
import { useSuspenseDashboard } from "../hooks/use-dashboard";

const executionsChartConfig = {
  count: {
    label: "Executions",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig;

const statusChartConfig = {
  count: {
    label: "Executions",
  },
} satisfies ChartConfig;

const statusColors: Record<string, string> = {
  SUCCESS: "oklch(0.62 0.17 145)",
  FAILED: "var(--destructive)",
  RUNNING: "var(--chart-3)",
  PENDING: "var(--chart-2)",
};

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  weekday: "short",
});

const formatDay = (date: string) =>
  dayFormatter.format(new Date(`${date}T00:00:00.000Z`));

const formatStatus = (status: string) =>
  `${status.charAt(0)}${status.slice(1).toLowerCase()}`;

type DashboardData = ReturnType<typeof useSuspenseDashboard>["data"];

const summaryCards = (data: DashboardData) => [
  {
    title: "Total Workflows",
    value: data.totals.workflows,
    detail: "Owned workflows",
    icon: WorkflowIcon,
    iconClassName: "text-primary",
  },
  {
    title: "Total Executions",
    value: data.totals.executions,
    detail: "All workflow runs",
    icon: ActivityIcon,
    iconClassName: "text-blue-600 dark:text-blue-400",
  },
  {
    title: "Successful Executions",
    value: data.totals.successfulExecutions,
    detail: `${data.totals.successRate.toFixed(1)}% success rate`,
    icon: CircleCheckBigIcon,
    iconClassName: "text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "Failed Executions",
    value: data.totals.failedExecutions,
    detail: "Runs requiring attention",
    icon: CircleXIcon,
    iconClassName: "text-destructive",
  },
];

const SummaryCards = ({ data }: { data: DashboardData }) => (
  <section
    aria-label="Workflow and execution overview"
    className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
  >
    {summaryCards(data).map((card) => (
      <Card key={card.title} className="gap-4 py-5 shadow-none">
        <CardHeader className="px-5">
          <CardDescription className="font-medium">
            {card.title}
          </CardDescription>
          <CardTitle className="text-3xl tabular-nums">
            {card.value.toLocaleString()}
          </CardTitle>
          <CardAction>
            <div className="rounded-lg bg-muted p-2">
              <card.icon className={`size-4 ${card.iconClassName}`} />
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="px-5 text-xs text-muted-foreground">
          {card.detail}
        </CardContent>
      </Card>
    ))}
  </section>
);

const DashboardCharts = ({ data }: { data: DashboardData }) => {
  const overTime = data.executionsOverTime.map((item) => ({
    ...item,
    day: formatDay(item.date),
  }));
  const byStatus = data.executionsByStatus.map((item) => ({
    ...item,
    label: formatStatus(item.status),
  }));

  return (
    <section
      aria-label="Execution analytics"
      className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]"
    >
      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Executions over time</CardTitle>
          <CardDescription>
            Daily execution volume for the last 7 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={executionsChartConfig}
            className="aspect-auto h-[260px] w-full"
          >
            <LineChart
              accessibilityLayer
              data={overTime}
              margin={{ left: 0, right: 12, top: 8 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                width={28}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="line" />}
              />
              <Line
                dataKey="count"
                type="monotone"
                stroke="var(--color-count)"
                strokeWidth={2}
                dot={{ fill: "var(--color-count)", r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardTitle>Execution status</CardTitle>
          <CardDescription>
            All executions grouped by current status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={statusChartConfig}
            className="aspect-auto h-[260px] w-full"
          >
            <BarChart
              accessibilityLayer
              data={byStatus}
              layout="vertical"
              margin={{ left: 0, right: 12 }}
            >
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                dataKey="label"
                type="category"
                tickLine={false}
                axisLine={false}
                width={58}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideLabel />}
              />
              <Bar dataKey="count" radius={4}>
                {byStatus.map((item) => (
                  <Cell key={item.status} fill={statusColors[item.status]} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </section>
  );
};

const EmptyDashboard = () => (
  <Empty className="border bg-card">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <LayoutDashboardIcon />
      </EmptyMedia>
      <EmptyTitle>Build your first workflow</EmptyTitle>
      <EmptyDescription>
        Create a workflow to start tracking executions and performance here.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <Button asChild>
        <Link href="/workflows">Create workflow</Link>
      </Button>
    </EmptyContent>
  </Empty>
);

const SectionHeader = ({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
}) => (
  <CardHeader className="border-b">
    <CardTitle>{title}</CardTitle>
    <CardDescription>{description}</CardDescription>
    <CardAction>
      <Button variant="ghost" size="sm" asChild>
        <Link href={href}>
          {linkLabel}
          <ArrowRightIcon />
        </Link>
      </Button>
    </CardAction>
  </CardHeader>
);

const RecentExecutions = ({ data }: { data: DashboardData }) => (
  <Card className="gap-0 py-0 shadow-none">
    <SectionHeader
      title="Recent Executions"
      description="The latest workflow runs"
      href="/executions"
      linkLabel="View all executions"
    />
    <CardContent className="px-0">
      {data.recentExecutions.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">
          No executions yet. Run a workflow to see execution history.
        </p>
      ) : (
        <div className="divide-y">
          {data.recentExecutions.map((execution) => (
            <Link
              key={execution.id}
              href={`/executions/${execution.id}`}
              className="block px-6 py-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {execution.workflowName}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock3Icon className="size-3" />
                      {execution.startedAt
                        ? `Started ${formatExecutionTimestamp(execution.startedAt)}`
                        : `Created ${formatExecutionTimestamp(execution.createdAt)}`}
                    </span>
                    <span>
                      {formatExecutionDuration(
                        execution.startedAt,
                        execution.completedAt,
                      )}
                    </span>
                  </div>
                </div>
                <ExecutionStatusBadge status={execution.status} />
              </div>
              {execution.status === "FAILED" && execution.error && (
                <p className="mt-2 line-clamp-2 text-xs text-destructive">
                  {execution.error}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </CardContent>
  </Card>
);

const RecentWorkflows = ({ data }: { data: DashboardData }) => (
  <Card className="gap-0 py-0 shadow-none">
    <SectionHeader
      title="Recent Workflows"
      description="Recently updated workflows"
      href="/workflows"
      linkLabel="View all workflows"
    />
    <CardContent className="px-0">
      {data.recentWorkflows.length === 0 ? (
        <p className="px-6 py-10 text-center text-sm text-muted-foreground">
          No workflows yet. Create one to begin automating.
        </p>
      ) : (
        <div className="divide-y">
          {data.recentWorkflows.map((workflow) => (
            <Link
              key={workflow.id}
              href={`/workflows/${workflow.id}`}
              className="flex items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{workflow.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {workflow.nodeCount}{" "}
                  {workflow.nodeCount === 1 ? "node" : "nodes"} &bull; Updated{" "}
                  {formatDistanceToNow(workflow.updatedAt, { addSuffix: true })}
                </p>
              </div>
              <Badge
                variant="outline"
                className={
                  workflow.isActive
                    ? "border-emerald-300/60 bg-emerald-100 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200"
                    : "text-muted-foreground"
                }
              >
                {workflow.isActive ? "Active" : "Inactive"}
              </Badge>
            </Link>
          ))}
        </div>
      )}
    </CardContent>
  </Card>
);

export const Dashboard = () => {
  const { data } = useSuspenseDashboard();
  const isEmpty = data.totals.workflows === 0 && data.totals.executions === 0;

  return (
    <div className="h-full p-4 md:px-10 md:py-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
        <header>
          <h1 className="text-lg font-semibold md:text-xl">Dashboard</h1>
          <p className="text-xs text-muted-foreground md:text-sm">
            Monitor your workflows and recent executions.
          </p>
        </header>

        <SummaryCards data={data} />
        <DashboardCharts data={data} />
        {isEmpty && <EmptyDashboard />}
        <section
          aria-label="Recent activity"
          className="grid gap-4 xl:grid-cols-2"
        >
          <RecentExecutions data={data} />
          <RecentWorkflows data={data} />
        </section>
      </div>
    </div>
  );
};

export const DashboardLoading = () => (
  <div className="h-full p-4 md:px-10 md:py-6">
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8">
      <div className="space-y-2">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {["workflows", "executions", "successful", "failed"].map((item) => (
          <Skeleton key={item} className="h-36 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <Skeleton className="h-[360px] rounded-xl" />
        <Skeleton className="h-[360px] rounded-xl" />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  </div>
);

export const DashboardError = () => (
  <div className="h-full p-4 md:px-10 md:py-6">
    <ErrorView message="Error loading dashboard data" />
  </div>
);
