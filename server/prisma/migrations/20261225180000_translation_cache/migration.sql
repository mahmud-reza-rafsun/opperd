-- CreateTable
CREATE TABLE "translation_cache" (
    "id" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "lang" TEXT NOT NULL,
    "translated" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "translation_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "translation_cache_lang_idx" ON "translation_cache"("lang");

-- CreateIndex
CREATE UNIQUE INDEX "translation_cache_hash_lang_key" ON "translation_cache"("hash", "lang");
