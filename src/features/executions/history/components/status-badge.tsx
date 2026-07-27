import { Badge } from "@/components/ui/badge";
import type {
  NodeExecutionStatus,
  WorkflowExecutionStatus,
} from "@/generated/prisma";
import { cn } from "@/lib/utils";

type ExecutionStatus = WorkflowExecutionStatus | NodeExecutionStatus;

const statusStyles: Record<ExecutionStatus, string> = {
  PENDING:
    "border-amber-300/60 bg-amber-100 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200",
  RUNNING:
    "border-blue-300/60 bg-blue-100 text-blue-900 dark:border-blue-700/60 dark:bg-blue-950/60 dark:text-blue-200",
  SUCCESS:
    "border-emerald-300/60 bg-emerald-100 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200",
  FAILED:
    "border-red-300/60 bg-red-100 text-red-900 dark:border-red-700/60 dark:bg-red-950/60 dark:text-red-200",
};

export const ExecutionStatusBadge = ({
  status,
  className,
}: {
  status: ExecutionStatus;
  className?: string;
}) => (
  <Badge variant="outline" className={cn(statusStyles[status], className)}>
    {status}
  </Badge>
);
