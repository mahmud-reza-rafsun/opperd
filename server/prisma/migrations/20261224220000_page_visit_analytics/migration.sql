-- Website visitor analytics: anonymous page visit record.
-- Personal data nei — shudhu random visitor id, page, desh/shohor, device.

-- CreateTable
CREATE TABLE "page_visit" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "country" TEXT,
    "city" TEXT,
    "device" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "page_visit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "page_visit_createdAt_idx" ON "page_visit"("createdAt");

-- CreateIndex
CREATE INDEX "page_visit_visitorId_createdAt_idx" ON "page_visit"("visitorId", "createdAt");

-- CreateIndex
CREATE INDEX "page_visit_path_createdAt_idx" ON "page_visit"("path", "createdAt");
