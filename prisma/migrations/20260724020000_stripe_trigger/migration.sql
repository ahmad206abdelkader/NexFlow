ALTER TYPE "NodeType" ADD VALUE 'stripeTrigger';

CREATE TABLE "StripeWebhook" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "signingSecretEncrypted" TEXT,
    "signingSecretKeyVersion" INTEGER,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "triggerNodeId" TEXT NOT NULL,
    "lastReceivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StripeWebhook_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StripeWebhookEvent" (
    "id" TEXT NOT NULL,
    "webhookConfigId" TEXT NOT NULL,
    "stripeEventId" TEXT NOT NULL,
    "stripeEventType" TEXT NOT NULL,
    "livemode" BOOLEAN NOT NULL,
    "payloadHash" TEXT NOT NULL,
    "inngestEventId" TEXT NOT NULL,
    "lastAttemptAt" TIMESTAMP(3),
    "queuedAt" TIMESTAMP(3),
    "processingStartedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StripeWebhookEvent_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "WorkflowExecution"
ADD COLUMN "stripeWebhookEventId" TEXT;

CREATE UNIQUE INDEX "StripeWebhook_publicId_key"
ON "StripeWebhook"("publicId");

CREATE UNIQUE INDEX "StripeWebhook_workflowId_triggerNodeId_key"
ON "StripeWebhook"("workflowId", "triggerNodeId");

CREATE INDEX "StripeWebhook_userId_workflowId_idx"
ON "StripeWebhook"("userId", "workflowId");

CREATE UNIQUE INDEX "StripeWebhookEvent_inngestEventId_key"
ON "StripeWebhookEvent"("inngestEventId");

CREATE UNIQUE INDEX "StripeWebhookEvent_webhookConfigId_stripeEventId_key"
ON "StripeWebhookEvent"("webhookConfigId", "stripeEventId");

CREATE INDEX "StripeWebhookEvent_webhookConfigId_createdAt_idx"
ON "StripeWebhookEvent"("webhookConfigId", "createdAt");

CREATE UNIQUE INDEX "WorkflowExecution_stripeWebhookEventId_key"
ON "WorkflowExecution"("stripeWebhookEventId");

ALTER TABLE "StripeWebhook"
ADD CONSTRAINT "StripeWebhook_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StripeWebhook"
ADD CONSTRAINT "StripeWebhook_workflowId_fkey"
FOREIGN KEY ("workflowId") REFERENCES "Workflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StripeWebhookEvent"
ADD CONSTRAINT "StripeWebhookEvent_webhookConfigId_fkey"
FOREIGN KEY ("webhookConfigId") REFERENCES "StripeWebhook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkflowExecution"
ADD CONSTRAINT "WorkflowExecution_stripeWebhookEventId_fkey"
FOREIGN KEY ("stripeWebhookEventId") REFERENCES "StripeWebhookEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
