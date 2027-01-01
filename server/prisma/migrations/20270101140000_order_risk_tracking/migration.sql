CREATE TYPE "OrderRiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
ALTER TABLE "order" ADD COLUMN "normalizedPhone" TEXT;
ALTER TABLE "order" ADD COLUMN "buyerIp" TEXT;
ALTER TABLE "order" ADD COLUMN "deviceFingerprint" TEXT;
ALTER TABLE "order" ADD COLUMN "riskScore" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "order" ADD COLUMN "riskLevel" "OrderRiskLevel" NOT NULL DEFAULT 'LOW';
ALTER TABLE "order" ADD COLUMN "riskReasons" JSONB;
CREATE INDEX "order_normalizedPhone_createdAt_idx" ON "order"("normalizedPhone", "createdAt");
CREATE INDEX "order_buyerIp_createdAt_idx" ON "order"("buyerIp", "createdAt");
CREATE INDEX "order_riskLevel_createdAt_idx" ON "order"("riskLevel", "createdAt");
CREATE TABLE "blocked_phone" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "reason" TEXT,
    "blockedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "blocked_phone_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "blocked_phone_phone_key" ON "blocked_phone"("phone");
