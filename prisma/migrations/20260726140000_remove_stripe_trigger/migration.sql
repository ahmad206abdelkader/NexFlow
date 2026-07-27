-- Remove Stripe trigger nodes before rebuilding the enum without
-- `stripeTrigger`. Related Connection rows are removed by their existing
-- cascading foreign keys.
DELETE FROM "Node"
WHERE "type" = 'stripeTrigger';

-- Remove the Stripe delivery relation while preserving workflow executions.
ALTER TABLE "WorkflowExecution"
DROP CONSTRAINT "WorkflowExecution_stripeWebhookEventId_fkey";

DROP INDEX "WorkflowExecution_stripeWebhookEventId_key";

ALTER TABLE "WorkflowExecution"
DROP COLUMN "stripeWebhookEventId";

-- Remove Stripe webhook configuration and delivery data.
DROP TABLE "StripeWebhookEvent";
DROP TABLE "StripeWebhook";

-- PostgreSQL enum values cannot be dropped directly, so recreate NodeType
-- with only the node types still supported by Nexflow.
ALTER TABLE "Node"
ALTER COLUMN "type" TYPE TEXT USING ("type"::TEXT);

DROP TYPE "NodeType";

CREATE TYPE "NodeType" AS ENUM (
    'INITIAL',
    'MANUAL_TRIGGER',
    'HTTP_REQUIST',
    'googleFormsTrigger'
);

ALTER TABLE "Node"
ALTER COLUMN "type" TYPE "NodeType" USING ("type"::"NodeType");
