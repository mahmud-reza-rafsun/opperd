-- Support chatbot: conversation, message, spam block
CREATE TABLE IF NOT EXISTS "support_conversation" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "userId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "support_conversation_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "support_conversation_visitorId_key" ON "support_conversation"("visitorId");
CREATE INDEX IF NOT EXISTS "support_conversation_status_lastMessageAt_idx" ON "support_conversation"("status", "lastMessageAt");

CREATE TABLE IF NOT EXISTS "support_message" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "flagged" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "support_message_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "support_message_conversationId_createdAt_idx" ON "support_message"("conversationId", "createdAt");

CREATE TABLE IF NOT EXISTS "support_block" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "offenseCount" INTEGER NOT NULL DEFAULT 1,
    "blockedUntil" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "support_block_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "support_block_visitorId_key" ON "support_block"("visitorId");
CREATE INDEX IF NOT EXISTS "support_block_blockedUntil_idx" ON "support_block"("blockedUntil");

DO $$ BEGIN
    ALTER TABLE "support_message" ADD CONSTRAINT "support_message_conversationId_fkey"
        FOREIGN KEY ("conversationId") REFERENCES "support_conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
