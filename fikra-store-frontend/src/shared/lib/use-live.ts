import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Refresh one part of a page on a timer instead of reloading the whole page.
 * The timer pauses while the tab is hidden and catches up when it comes back.
 */
export function useLive<T>(
  load: () => Promise<T>,
  intervalMs = 10_000,
  options: { enabled?: boolean } = {},
) {
  const enabled = options.enabled ?? true;
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const aliveRef = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const next = await loadRef.current();
      if (!aliveRef.current) return;
      setData(next);
      setError(null);
    } catch (cause) {
      if (!aliveRef.current) return;
      setError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    aliveRef.current = true;
    if (!enabled) {
      setLoading(false);
      return;
    }
    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, intervalMs);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      aliveRef.current = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, intervalMs, refresh]);

  return { data, loading, error, refresh };
}
