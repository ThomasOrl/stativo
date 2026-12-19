import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { keepAwake } from './keepAwake';

describe('keepAwake', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("appelle l'adresse publique à chaque intervalle, même après un échec", async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce(new Error('réseau')).mockResolvedValue(new Response('{"ok":true}'));
    vi.stubGlobal('fetch', fetchMock);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const timer = keepAwake('https://exemple.test', 1000);
    await vi.advanceTimersByTimeAsync(2000);
    clearInterval(timer);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0]![0])).toBe('https://exemple.test/api/health');
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
