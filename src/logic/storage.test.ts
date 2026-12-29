import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestPersistentStorage } from './storage';

afterEach(() => vi.unstubAllGlobals());
describe('persistent storage', () => {
  it('requests persistence when supported and does not ask again once granted', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    vi.stubGlobal('navigator', { storage: { persisted: () => Promise.resolve(false), persist } });
    expect(await requestPersistentStorage()).toBe('persistent');
    expect(persist).toHaveBeenCalledOnce();
    persist.mockClear();
    vi.stubGlobal('navigator', { storage: { persisted: () => Promise.resolve(true), persist } });
    expect(await requestPersistentStorage()).toBe('persistent');
    expect(persist).not.toHaveBeenCalled();
  });
  it('continues when unavailable, denied or rejected', async () => {
    vi.stubGlobal('navigator', {});
    expect(await requestPersistentStorage()).toBe('unsupported');
    vi.stubGlobal('navigator', { storage: { persist: () => Promise.resolve(false) } });
    expect(await requestPersistentStorage()).toBe('best-effort');
    vi.stubGlobal('navigator', { storage: { persist: () => Promise.reject(new Error('Denied')) } });
    expect(await requestPersistentStorage()).toBe('best-effort');
  });
});
