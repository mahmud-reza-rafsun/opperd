-- Like count card-e instant dekhano + recommendation score-er jonno
ALTER TABLE "product" ADD COLUMN "likeCount" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "product_like" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "product_like_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "product_like_userId_productId_key" ON "product_like"("userId", "productId");
CREATE INDEX "product_like_productId_createdAt_idx" ON "product_like"("productId", "createdAt");
CREATE INDEX "product_like_userId_createdAt_idx" ON "product_like"("userId", "createdAt");
CREATE INDEX "product_status_isDeleted_likeCount_idx" ON "product"("status", "isDeleted", "likeCount");
CREATE INDEX "product_status_isDeleted_viewCount_idx" ON "product"("status", "isDeleted", "viewCount");

ALTER TABLE "product_like" ADD CONSTRAINT "product_like_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_like" ADD CONSTRAINT "product_like_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "product" ADD COLUMN "ratingAvg" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "product" ADD COLUMN "ratingCount" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "product_review" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "text" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "product_review_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "product_review_userId_productId_key" ON "product_review"("userId", "productId");
CREATE INDEX "product_review_productId_createdAt_idx" ON "product_review"("productId", "createdAt");
ALTER TABLE "product_review" ADD CONSTRAINT "product_review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_review" ADD CONSTRAINT "product_review_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "product_comment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "parentId" TEXT,
    "text" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "product_comment_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "product_comment_productId_parentId_createdAt_idx" ON "product_comment"("productId", "parentId", "createdAt");
CREATE INDEX "product_comment_userId_createdAt_idx" ON "product_comment"("userId", "createdAt");
ALTER TABLE "product_comment" ADD CONSTRAINT "product_comment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_comment" ADD CONSTRAINT "product_comment_productId_fkey" FOREIGN KEY ("productId") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "product_comment" ADD CONSTRAINT "product_comment_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "product_comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
