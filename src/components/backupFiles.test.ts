// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { canShareBackup, deliverBackup } from './backupFiles';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });
describe('backup delivery', () => {
  it('invokes the share sheet immediately when file sharing is supported', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { canShare: () => true, share });
    const file = new File(['{}'], 'backup.json', { type: 'application/json' });
    const result = deliverBackup(file);
    expect(share).toHaveBeenCalledWith({ files: [file], title: 'Gym Tracker backup' });
    expect(await result).toBe(true);
  });
  it('does not download after the share sheet is cancelled', async () => {
    vi.stubGlobal('navigator', { canShare: () => true, share: vi.fn().mockRejectedValue(new DOMException('Cancelled', 'AbortError')) });
    expect(await deliverBackup(new File(['{}'], 'backup.json'))).toBe(false);
  });
  it('falls back to a file download and revokes its blob URL after handoff', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('navigator', {});
    const create = vi.fn().mockReturnValue('blob:backup');
    const revoke = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke });
    let name = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { name = this.download; });
    const file = new File(['{}'], 'backup.json');
    expect(canShareBackup(file)).toBe(false);
    expect(await deliverBackup(file)).toBe(true);
    expect(name).toBe('backup.json');
    expect(create).toHaveBeenCalledWith(file);
    expect(revoke).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(revoke).toHaveBeenCalledWith('blob:backup');
  });
});
