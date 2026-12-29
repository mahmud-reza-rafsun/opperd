-- Product stock: quantity + available / not available / stock out
ALTER TYPE "ProductStatus" ADD VALUE IF NOT EXISTS 'UNAVAILABLE';
ALTER TYPE "ProductStatus" ADD VALUE IF NOT EXISTS 'OUT_OF_STOCK';
ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "quantity" INTEGER NOT NULL DEFAULT 1;
