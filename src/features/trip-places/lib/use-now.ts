'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * A single ticking clock for status calculations. Starts after mount to avoid
 * server/client hydration differences, refreshes on tab visibility, and calls
 * the returned `refresh` to force an update (for example after a save).
 */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState<Date | null>(null);
  const refresh = useCallback(() => setNow(new Date()), []);

  useEffect(() => {
    // Defer the first tick so the effect only subscribes to timers/events.
    const initialTick = window.setTimeout(refresh, 0);
    const timer = window.setInterval(refresh, intervalMs);
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearTimeout(initialTick);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [intervalMs, refresh]);

  return { now, refresh };
}
