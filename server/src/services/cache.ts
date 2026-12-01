import Redis from 'ioredis';
import { config } from '../config';

// Redis is optional: without REDIS_URL the app runs with caching disabled.
let client: Redis | null = null;

if (config.redisUrl) {
  client = new Redis(config.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 1 });
  client.connect().catch((err) => {
    console.warn('[cache] Redis unavailable, caching disabled:', err.message);
    client = null;
  });
}

export async function getCached<T>(key: string): Promise<T | null> {
  if (!client) return null;
  try {
    const raw = await client.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function setCached(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
  if (!client) return;
  try {
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    /* cache failures must never break a request */
  }
}

export async function invalidate(prefix: string): Promise<void> {
  if (!client) return;
  try {
    const keys = await client.keys(`${prefix}*`);
    if (keys.length) await client.del(...keys);
  } catch {
    /* ignore */
  }
}
