import { envVars } from "./env";
import { logger } from "./logger";

// Cache structure:
// - REDIS_URL env thakle Redis (ioredis, lazy connect)
// - na thakle in-memory Map, short TTL
// Redis down holeo request fail hobe na, in-memory fallback-e chole jabe.

type MemoryEntry = { value: string; expiresAt: number };

const memoryStore = new Map<string, MemoryEntry>();
const MAX_MEMORY_ENTRIES = 1000;

const memoryGet = (key: string): string | null => {
  const entry = memoryStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return entry.value;
};

const memorySet = (key: string, value: string, ttlSeconds: number) => {
  if (memoryStore.size >= MAX_MEMORY_ENTRIES) {
    // Sobcheye purono entry gula fele dao (Map insertion order)
    const oldest = memoryStore.keys().next().value;
    if (oldest) memoryStore.delete(oldest);
  }
  memoryStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
};

// Redis client lazy: prothom cache use-e toiri hoy, env na thakle kokhono na.
type RedisClient = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string, mode: "EX", ttl: number) => Promise<unknown>;
  del: (key: string) => Promise<unknown>;
  incr: (key: string) => Promise<number>;
  on: (event: string, handler: (err: Error) => void) => void;
};

let redisClient: RedisClient | null = null;
let redisInitFailed = false;

const getRedis = async (): Promise<RedisClient | null> => {
  if (!envVars.REDIS_URL || redisInitFailed) return null;
  if (redisClient) return redisClient;
  try {
    const { default: Redis } = await import("ioredis");
    const client = new Redis(envVars.REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
    }) as unknown as RedisClient;
    client.on("error", (err) => {
      logger.error("Redis cache error, in-memory fallback use hobe:", err.message);
    });
    redisClient = client;
    return redisClient;
  } catch (error) {
    redisInitFailed = true;
    logger.error("Redis cache init fail, in-memory fallback:", error);
    return null;
  }
};

export const cacheGet = async <T>(key: string): Promise<T | null> => {
  try {
    const redis = await getRedis();
    const raw = redis ? await redis.get(key) : memoryGet(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    const raw = memoryGet(key);
    return raw ? (JSON.parse(raw) as T) : null;
  }
};

export const cacheSet = async (
  key: string,
  value: unknown,
  ttlSeconds: number = envVars.CACHE_TTL_SECONDS,
): Promise<void> => {
  const raw = JSON.stringify(value);
  // In-memory-teo rekhe dao, Redis down hole fallback kaj korbe
  memorySet(key, raw, ttlSeconds);
  try {
    const redis = await getRedis();
    if (redis) await redis.set(key, raw, "EX", ttlSeconds);
  } catch {
    // cache fail hole request fail na
  }
};

export const cacheDel = async (key: string): Promise<void> => {
  memoryStore.delete(key);
  try {
    const redis = await getRedis();
    if (redis) await redis.del(key);
  } catch {
    // ignore
  }
};

// Namespace version: product create/update/delete hole version barbe,
// purono list cache key gula emnitei invalid hoye jabe (TTL-e muche jabe).
const versionKey = (namespace: string) => `cache-version:${namespace}`;

export const getCacheVersion = async (namespace: string): Promise<number> => {
  const version = await cacheGet<number>(versionKey(namespace));
  return version ?? 1;
};

export const bumpCacheVersion = async (namespace: string): Promise<void> => {
  const current = await getCacheVersion(namespace);
  // Version key lomba TTL: na hole purono key abar valid hoye jete pare
  await cacheSet(versionKey(namespace), current + 1, 60 * 60 * 24);
};

export const isRedisCacheEnabled = () => Boolean(envVars.REDIS_URL);
