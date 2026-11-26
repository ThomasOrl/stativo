interface Entry<T> {
  value: T;
  storedAt: number;
  expiresAt: number;
}

export interface Cached<T> {
  value: T;
  /** When the value was fetched from the provider. */
  fetchedAt: Date;
}

/**
 * Small in-memory TTL cache with in-flight request de-duplication, so that
 * concurrent requests for the same resource hit the provider only once.
 * When a refresh fails, the last value (up to `staleForMs` old) is served
 * with its original fetch time, so the UI shows its real age.
 * Swap for Redis when running more than one backend instance.
 */
export class MemoryCache {
  private readonly entries = new Map<string, Entry<unknown>>();
  private readonly inflight = new Map<string, Promise<Cached<unknown>>>();

  constructor(
    private readonly maxEntries = 2000,
    private readonly staleForMs = 24 * 60 * 60 * 1000,
  ) {}

  async getOrLoad<T>(key: string, ttlMs: number | ((value: T) => number), load: () => Promise<T>): Promise<Cached<T>> {
    const now = Date.now();
    const hit = this.entries.get(key) as Entry<T> | undefined;
    if (hit && hit.expiresAt > now) return { value: hit.value, fetchedAt: new Date(hit.storedAt) };

    const pending = this.inflight.get(key) as Promise<Cached<T>> | undefined;
    if (pending) return pending;

    const promise = load()
      .then((value) => {
        const storedAt = Date.now();
        const ttl = typeof ttlMs === 'function' ? ttlMs(value) : ttlMs;
        this.set(key, { value, storedAt, expiresAt: storedAt + ttl });
        return { value, fetchedAt: new Date(storedAt) };
      })
      .catch((err: unknown) => {
        if (hit && Date.now() - hit.storedAt < this.staleForMs) return { value: hit.value, fetchedAt: new Date(hit.storedAt) };
        throw err;
      })
      .finally(() => this.inflight.delete(key));
    this.inflight.set(key, promise);
    return promise;
  }

  private set(key: string, entry: Entry<unknown>) {
    this.entries.delete(key);
    if (this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    this.entries.set(key, entry);
  }

  clear() {
    this.entries.clear();
  }
}
