-- Seller account: free seller profile (NID must, trade license optional)
-- + payout request.

-- CreateEnum
CREATE TYPE "SellerPayoutMethod" AS ENUM ('BKASH', 'BANK');

-- CreateEnum
CREATE TYPE "SellerStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "SellerKycStatus" AS ENUM ('NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PayoutRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID', 'REJECTED');

-- CreateTable
CREATE TABLE "seller_profile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT,
    "country" TEXT,
    "payoutMethod" "SellerPayoutMethod" NOT NULL,
    "bkashNumber" TEXT,
    "bankName" TEXT,
    "bankAccountName" TEXT,
    "bankAccountNumber" TEXT,
    "nidNumber" TEXT NOT NULL,
    "nidCardUrl" TEXT NOT NULL,
    "tradeLicenseNumber" TEXT,
    "tradeLicenseDocUrl" TEXT,
    "kycStatus" "SellerKycStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
    "kycNote" TEXT,
    "status" "SellerStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seller_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payout_request" (
    "id" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'BDT',
    "method" TEXT NOT NULL,
    "status" "PayoutRequestStatus" NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payout_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "seller_profile_userId_key" ON "seller_profile"("userId");

-- CreateIndex
CREATE INDEX "seller_profile_status_idx" ON "seller_profile"("status");

-- CreateIndex
CREATE INDEX "seller_profile_kycStatus_idx" ON "seller_profile"("kycStatus");

-- CreateIndex
CREATE INDEX "seller_profile_createdAt_idx" ON "seller_profile"("createdAt");

-- CreateIndex
CREATE INDEX "payout_request_sellerId_createdAt_idx" ON "payout_request"("sellerId", "createdAt");

-- CreateIndex
CREATE INDEX "payout_request_status_createdAt_idx" ON "payout_request"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "seller_profile" ADD CONSTRAINT "seller_profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout_request" ADD CONSTRAINT "payout_request_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
