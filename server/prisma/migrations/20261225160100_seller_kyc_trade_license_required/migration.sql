-- Trade license chara keu Verified/Pending thakbe na:
-- NID ache, trade license baki — ei status-e namiye dao.
UPDATE "seller_profile"
SET "kycStatus" = 'NID_SUBMITTED'
WHERE "kycStatus" IN ('PENDING', 'VERIFIED')
  AND ("tradeLicenseNumber" IS NULL OR "tradeLicenseDocUrl" IS NULL);
