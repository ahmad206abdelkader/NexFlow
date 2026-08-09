ALTER TYPE "CredentialProvider" ADD VALUE 'DISCORD_APP';

ALTER TYPE "NodeType" ADD VALUE 'DISCORD_TRIGGER';
ALTER TYPE "NodeType" ADD VALUE 'SEND_DISCORD_REPLY';

CREATE TABLE "DiscordInteractionEndpoint" (
    "id" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "commandName" TEXT NOT NULL DEFAULT 'ask',
    "userId" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "triggerNodeId" TEXT NOT NULL,
    "credentialId" TEXT NOT NULL,
    "lastVerifiedAt" TIMESTAMP(3),
    "lastReceivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscordInteractionEndpoint_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DiscordInteractionDelivery" (
    "id" TEXT NOT NULL,
    "endpointId" TEXT NOT NULL,
    "interactionId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "payloadHash" TEXT NOT NULL,
    "encryptedInteractionToken" TEXT,
    "encryptionKeyVersion" INTEGER,
    "tokenExpiresAt" TIMESTAMP(3) NOT NULL,
    "inngestEventId" TEXT NOT NULL,
    "lastAttemptAt" TIMESTAMP(3),
    "queuedAt" TIMESTAMP(3),
    "processingStartedAt" TIMESTAMP(3),
    "respondedAt" TIMESTAMP(3),
    "responseMessageId" TEXT,
    "responseContentHash" TEXT,
    "completedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscordInteractionDelivery_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "WorkflowExecution"
ADD COLUMN "discordInteractionId" TEXT;

CREATE UNIQUE INDEX "DiscordInteractionEndpoint_publicId_key"
ON "DiscordInteractionEndpoint"("publicId");

CREATE UNIQUE INDEX "DiscordInteractionEndpoint_credentialId_key"
ON "DiscordInteractionEndpoint"("credentialId");

CREATE UNIQUE INDEX "DiscordInteractionEndpoint_workflowId_triggerNodeId_key"
ON "DiscordInteractionEndpoint"("workflowId", "triggerNodeId");

CREATE INDEX "DiscordInteractionEndpoint_userId_workflowId_idx"
ON "DiscordInteractionEndpoint"("userId", "workflowId");

CREATE UNIQUE INDEX "DiscordInteractionDelivery_inngestEventId_key"
ON "DiscordInteractionDelivery"("inngestEventId");

CREATE UNIQUE INDEX "DiscordInteractionDelivery_endpointId_interactionId_key"
ON "DiscordInteractionDelivery"("endpointId", "interactionId");

CREATE INDEX "DiscordInteractionDelivery_endpointId_createdAt_idx"
ON "DiscordInteractionDelivery"("endpointId", "createdAt");

CREATE INDEX "DiscordInteractionDelivery_queuedAt_tokenExpiresAt_idx"
ON "DiscordInteractionDelivery"("queuedAt", "tokenExpiresAt");

CREATE UNIQUE INDEX "WorkflowExecution_discordInteractionId_key"
ON "WorkflowExecution"("discordInteractionId");

ALTER TABLE "DiscordInteractionEndpoint"
ADD CONSTRAINT "DiscordInteractionEndpoint_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "user"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DiscordInteractionEndpoint"
ADD CONSTRAINT "DiscordInteractionEndpoint_workflowId_fkey"
FOREIGN KEY ("workflowId") REFERENCES "Workflow"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DiscordInteractionEndpoint"
ADD CONSTRAINT "DiscordInteractionEndpoint_credentialId_fkey"
FOREIGN KEY ("credentialId") REFERENCES "Credential"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "DiscordInteractionDelivery"
ADD CONSTRAINT "DiscordInteractionDelivery_endpointId_fkey"
FOREIGN KEY ("endpointId") REFERENCES "DiscordInteractionEndpoint"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "WorkflowExecution"
ADD CONSTRAINT "WorkflowExecution_discordInteractionId_fkey"
FOREIGN KEY ("discordInteractionId") REFERENCES "DiscordInteractionDelivery"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
