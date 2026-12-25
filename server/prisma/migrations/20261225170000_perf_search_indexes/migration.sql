-- Performance indexes (10k concurrent preparation)
-- Search-e ILIKE '%term%' chole productTitle/description-e: normal
-- btree index-e kaj hoy na, full-table scan hoto. pg_trgm GIN index
-- diye substring search-o index diye hobe.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "product_productTitle_trgm_idx"
  ON "product" USING gin ("productTitle" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "product_description_trgm_idx"
  ON "product" USING gin ("description" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "user_name_trgm_idx"
  ON "user" USING gin ("name" gin_trgm_ops);
CREATE INDEX IF NOT EXISTS "user_email_trgm_idx"
  ON "user" USING gin ("email" gin_trgm_ops);

-- Featured list + price filter-er jonno composite index
CREATE INDEX IF NOT EXISTS "product_isFeatured_status_createdAt_idx"
  ON "product"("isFeatured", "status", "createdAt");
CREATE INDEX IF NOT EXISTS "product_status_isDeleted_price_idx"
  ON "product"("status", "isDeleted", "price");
