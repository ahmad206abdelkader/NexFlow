ALTER TYPE "CredentialProvider" ADD VALUE 'TELEGRAM_BOT';

ALTER TYPE "NodeType" ADD VALUE 'SEND_TELEGRAM_MESSAGE';
ALTER TYPE "NodeType" ADD VALUE 'TELEGRAM_TRIGGER';

CREATE TABLE "TelegramWebhook" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "secretHash" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "triggerNodeId" TEXT NOT NULL,
    "credentialId" TEXT NOT NULL,
    "lastRegisteredUrl" TEXT,
    "botId" TEXT,
    "botUsername" TEXT,
    "botFirstName" TEXT,
    "pendingUpdateCount" INTEGER NOT NULL DEFAULT 0,
    "lastErrorMessage" TEXT,
    "lastReceivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TelegramWebhook_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TelegramWebhookUpdate" (
    "id" TEXT NOT NULL,
    "telegramWebhookId" TEXT NOT NULL,
    "updateId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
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

    CONSTRAINT "TelegramWebhookUpdate_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "WorkflowExecution" ADD COLUMN "telegramUpdateId" TEXT;

CREATE UNIQUE INDEX "TelegramWebhook_publicId_key"
ON "TelegramWebhook"("publicId");

CREATE UNIQUE INDEX "TelegramWebhook_workflowId_triggerNodeId_key"
ON "TelegramWebhook"("workflowId", "triggerNodeId");

CREATE INDEX "TelegramWebhook_userId_workflowId_idx"
ON "TelegramWebhook"("userId", "workflowId");

CREATE INDEX "TelegramWebhook_credentialId_idx"
ON "TelegramWebhook"("credentialId");

CREATE UNIQUE INDEX "TelegramWebhookUpdate_inngestEventId_key"
ON "TelegramWebhookUpdate"("inngestEventId");

CREATE UNIQUE INDEX "TelegramWebhookUpdate_telegramWebhookId_updateId_key"
ON "TelegramWebhookUpdate"("telegramWebhookId", "updateId");

CREATE INDEX "TelegramWebhookUpdate_telegramWebhookId_createdAt_idx"
ON "TelegramWebhookUpdate"("telegramWebhookId", "createdAt");

CREATE UNIQUE INDEX "WorkflowExecution_telegramUpdateId_key"
ON "WorkflowExecution"("telegramUpdateId");

ALTER TABLE "TelegramWebhook"
ADD CONSTRAINT "TelegramWebhook_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "user"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TelegramWebhook"
ADD CONSTRAINT "TelegramWebhook_workflowId_fkey"
FOREIGN KEY ("workflowId") REFERENCES "Workflow"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TelegramWebhook"
ADD CONSTRAINT "TelegramWebhook_credentialId_fkey"
FOREIGN KEY ("credentialId") REFERENCES "Credential"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "TelegramWebhookUpdate"
ADD CONSTRAINT "TelegramWebhookUpdate_telegramWebhookId_fkey"
FOREIGN KEY ("telegramWebhookId") REFERENCES "TelegramWebhook"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkflowExecution"
ADD CONSTRAINT "WorkflowExecution_telegramUpdateId_fkey"
FOREIGN KEY ("telegramUpdateId") REFERENCES "TelegramWebhookUpdate"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
