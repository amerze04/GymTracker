// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useToday } from './useToday';

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('today clock', () => {
  it('updates at local midnight without reopening the page', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 2, 23, 59, 59));
    const { result } = renderHook(useToday);
    expect(result.current).toBe('2026-01-02');
    act(() => { vi.advanceTimersByTime(1100); });
    expect(result.current).toBe('2026-01-03');
  });
  it('refreshes after focus and visible-page events when background timers were suspended', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 2, 12));
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    const { result } = renderHook(useToday);
    vi.setSystemTime(new Date(2026, 0, 3, 12));
    act(() => { window.dispatchEvent(new Event('focus')); });
    expect(result.current).toBe('2026-01-03');
    vi.setSystemTime(new Date(2026, 0, 4, 12));
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(result.current).toBe('2026-01-04');
  });
});
