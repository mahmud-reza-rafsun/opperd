-- Buyer-country converted charge: order-e charged amount/currency/rate lock
ALTER TABLE "order" ADD COLUMN "buyerCountry" TEXT;
ALTER TABLE "order" ADD COLUMN "chargedAmount" DECIMAL(14,2);
ALTER TABLE "order" ADD COLUMN "chargedCurrency" TEXT;
ALTER TABLE "order" ADD COLUMN "exchangeRate" DECIMAL(18,8);

-- Payment charge currency buyer desh onujayi hote pare (DKK, PLN, ...)
-- tai enum theke TEXT; purono value oporibortito thakbe.
ALTER TABLE "payment" ALTER COLUMN "currency" TYPE TEXT USING "currency"::text;
ALTER TABLE "payment" ALTER COLUMN "currency" SET DEFAULT 'BDT';
ALTER TABLE "payment" ALTER COLUMN "amount" TYPE DECIMAL(14,2);
