-- Account settings (profile/preferences/deactivate) + site settings
-- (siteName/contact/commission/delivery charge).

-- CreateEnum
CREATE TYPE "ProfileVisibility" AS ENUM ('PUBLIC', 'PRIVATE');

-- CreateEnum
CREATE TYPE "Appearance" AS ENUM ('SYSTEM', 'LIGHT', 'DARK');

-- AlterTable: user-e account settings field gula
ALTER TABLE "user" ADD COLUMN "username" TEXT,
ADD COLUMN "bio" TEXT,
ADD COLUMN "phone" TEXT,
ADD COLUMN "notifyEmail" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "notifyOrderUpdates" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "notifyPromotions" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "notifyMessages" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "profileVisibility" "ProfileVisibility" NOT NULL DEFAULT 'PUBLIC',
ADD COLUMN "showEmail" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "showPhone" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "appearance" "Appearance" NOT NULL DEFAULT 'SYSTEM',
ADD COLUMN "language" TEXT NOT NULL DEFAULT 'en',
ADD COLUMN "deactivatedAt" TIMESTAMP(3),
ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- AlterTable: site_setting-e admin settings field gula
-- commissionPercent null = env PLATFORM_COMMISSION_PERCENT cholbe
ALTER TABLE "site_setting" ADD COLUMN "siteName" TEXT NOT NULL DEFAULT 'Opperd',
ADD COLUMN "contactEmail" TEXT,
ADD COLUMN "contactPhone" TEXT,
ADD COLUMN "commissionPercent" DECIMAL(5,2),
ADD COLUMN "deliveryCharge" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "user_username_key" ON "user"("username");
