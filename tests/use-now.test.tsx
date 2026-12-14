// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { useNow } from '@/features/trip-places/lib/use-now';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('useNow', () => {
  it('starts null and fills in the current time after mount', () => {
    const { result } = renderHook(() => useNow());

    expect(result.current.now).toBeNull();

    act(() => {
      vi.advanceTimersByTime(0);
    });

    expect(result.current.now).toEqual(new Date('2026-01-01T00:00:00.000Z'));
  });

  it('ticks on the configured interval', () => {
    const { result } = renderHook(() => useNow(60_000));

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(result.current.now).toEqual(new Date('2026-01-01T00:01:00.000Z'));
  });

  it('refreshes when the page becomes visible again', () => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });

    const { result } = renderHook(() => useNow(60_000));

    vi.setSystemTime(new Date('2026-01-01T00:05:00.000Z'));

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current.now).toEqual(new Date('2026-01-01T00:05:00.000Z'));
  });

  it('exposes a manual refresh', () => {
    const { result } = renderHook(() => useNow(60_000));

    vi.setSystemTime(new Date('2026-01-01T00:02:00.000Z'));

    act(() => {
      result.current.refresh();
    });

    expect(result.current.now).toEqual(new Date('2026-01-01T00:02:00.000Z'));
  });
});
