-- CreateEnum
CREATE TYPE "CouponType" AS ENUM ('PERCENT', 'FIXED');

-- CreateEnum
CREATE TYPE "FestivalTheme" AS ENUM ('NORMAL', 'EID', 'CHRISTMAS', 'HALLOWEEN', 'BLACK_FRIDAY', 'CYBER_MONDAY', 'NEW_YEAR', 'VALENTINES_DAY', 'EASTER', 'RAMADAN', 'DIWALI', 'BOXING_DAY', 'MOTHERS_DAY', 'SUMMER_SALE');

-- AlterTable: order-e coupon discount record
ALTER TABLE "order" ADD COLUMN "couponCode" TEXT,
ADD COLUMN "discountAmount" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "coupon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" "CouponType" NOT NULL DEFAULT 'PERCENT',
    "value" DECIMAL(12,2) NOT NULL,
    "minOrder" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3),
    "usageLimit" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_setting" (
    "id" TEXT NOT NULL DEFAULT 'site',
    "festivalTheme" "FestivalTheme" NOT NULL DEFAULT 'NORMAL',
    "bannerText" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_setting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "coupon_code_key" ON "coupon"("code");

-- CreateIndex
CREATE INDEX "coupon_isActive_expiresAt_idx" ON "coupon"("isActive", "expiresAt");
