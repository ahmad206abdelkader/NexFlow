-- Inngest serializes workflow runs with a per-workflow concurrency limit.
-- Keeping this partial unique index makes an orphaned PENDING/RUNNING row
-- block every later webhook delivery before Inngest can execute it.
DROP INDEX IF EXISTS "WorkflowExecution_one_active_per_workflow";
