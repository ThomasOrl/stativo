import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryCache } from './MemoryCache';

describe('MemoryCache', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('recharge une valeur expirée en faisant attendre, sans option', async () => {
    const cache = new MemoryCache();
    const load = vi.fn().mockResolvedValueOnce('v1').mockResolvedValueOnce('v2');
    await cache.getOrLoad('k', 1000, load);
    vi.advanceTimersByTime(2000);
    const res = await cache.getOrLoad('k', 1000, load);
    expect(res.value).toBe('v2');
    expect(res.refreshing).toBeUndefined();
  });

  it('sert la valeur expirée tout de suite et recharge en arrière-plan', async () => {
    const cache = new MemoryCache();
    let resolve!: (v: string) => void;
    const load = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('v1')
      .mockImplementationOnce(() => new Promise((r) => (resolve = r)));
    const opts = { staleWhileRevalidateMs: 10_000 };
    await cache.getOrLoad('k', 1000, load, opts);
    vi.advanceTimersByTime(2000);

    const stale = await cache.getOrLoad('k', 1000, load, opts);
    expect(stale).toMatchObject({ value: 'v1', refreshing: true });
    // Une deuxième demande pendant le rechargement ne relance pas le fournisseur.
    await cache.getOrLoad('k', 1000, load, opts);
    expect(load).toHaveBeenCalledTimes(2);

    resolve('v2');
    await vi.runAllTimersAsync();
    const fresh = await cache.getOrLoad('k', 1000, load, opts);
    expect(fresh.value).toBe('v2');
    expect(fresh.refreshing).toBeUndefined();
  });

  it('fait attendre quand la valeur est trop ancienne pour être servie', async () => {
    const cache = new MemoryCache();
    const load = vi.fn().mockResolvedValueOnce('v1').mockResolvedValueOnce('v2');
    await cache.getOrLoad('k', 1000, load, { staleWhileRevalidateMs: 5000 });
    vi.advanceTimersByTime(10_000);
    expect((await cache.getOrLoad('k', 1000, load, { staleWhileRevalidateMs: 5000 })).value).toBe('v2');
  });

  it("garde l'ancienne valeur si le rechargement en arrière-plan échoue", async () => {
    const cache = new MemoryCache();
    const load = vi.fn().mockResolvedValueOnce('v1').mockRejectedValueOnce(new Error('503')).mockResolvedValueOnce('v3');
    const opts = { staleWhileRevalidateMs: 10_000 };
    await cache.getOrLoad('k', 1000, load, opts);
    vi.advanceTimersByTime(2000);
    expect((await cache.getOrLoad('k', 1000, load, opts)).value).toBe('v1');
    await vi.runAllTimersAsync();
    expect((await cache.getOrLoad('k', 1000, load, opts)).value).toBe('v1');
  });
});
