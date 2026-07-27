CREATE TYPE "CredentialProvider" AS ENUM ('GEMINI');

CREATE TABLE "Credential" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provider" "CredentialProvider" NOT NULL,
    "encryptedSecret" TEXT NOT NULL,
    "encryptionKeyVersion" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Credential_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Credential_userId_createdAt_idx"
ON "Credential"("userId", "createdAt");

ALTER TABLE "Credential"
ADD CONSTRAINT "Credential_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
