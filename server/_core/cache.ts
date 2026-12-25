// Small in-process cache for expensive admin reads (dashboard, lists).
//
// Why in-process instead of Redis: this app runs on a single Pterodactyl
// server, so its own memory is the fastest cache — no extra service to
// provision and no network round trip per lookup, which is what Redis
// would add. Redis only wins with several app servers sharing one cache;
// if that ever happens, this module is the one place to swap the backend
// (keep the same get/set/clear API and the same TTL semantics).
//
// Safety: entries live at most 30 seconds, and every successful mutation
// (any admin or public write through tRPC) clears the whole cache, so a
// save you just made is never hidden behind a stale entry. If the
// database is edited outside this process, entries can be up to 30
// seconds stale — that is the documented trade-off.

type Entry = { expiresAt: number; value: unknown };

const store = new Map<string, Entry>();

export const ADMIN_CACHE_TTL_MS = 30_000;

export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function cacheSet(key: string, value: unknown, ttlMs: number = ADMIN_CACHE_TTL_MS): void {
  store.set(key, { expiresAt: Date.now() + ttlMs, value });
}

export function clearAdminCache(): void {
  store.clear();
}

export async function cached<T>(key: string, fn: () => Promise<T>, ttlMs: number = ADMIN_CACHE_TTL_MS): Promise<T> {
  const hit = cacheGet<T>(key);
  if (hit !== undefined) return hit;
  const value = await fn();
  cacheSet(key, value, ttlMs);
  return value;
}
