-- AlterEnum: tracking timeline-er majher dhap duto
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'PROCESSING';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'OUT_FOR_DELIVERY';

-- CreateTable
CREATE TABLE "order_status_history" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_status_history_orderId_createdAt_idx" ON "order_status_history"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: purono order-e ja jana ache tai bosai —
-- placed = createdAt, paid = paidAt, current status = updatedAt.
INSERT INTO "order_status_history" ("id", "orderId", "status", "createdAt")
SELECT gen_random_uuid()::text, "id", 'PENDING', "createdAt" FROM "order";

INSERT INTO "order_status_history" ("id", "orderId", "status", "createdAt")
SELECT gen_random_uuid()::text, "id", 'PAID', "paidAt" FROM "order"
WHERE "paidAt" IS NOT NULL AND "status" <> 'PENDING';

INSERT INTO "order_status_history" ("id", "orderId", "status", "createdAt")
SELECT gen_random_uuid()::text, "id", "status", "updatedAt" FROM "order"
WHERE "status" NOT IN ('PENDING')
  AND NOT ("status" = 'PAID' AND "paidAt" IS NOT NULL);
