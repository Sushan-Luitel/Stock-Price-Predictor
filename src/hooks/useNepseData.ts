import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Custom hook to fetch and poll NEPSE market data.
 * Polls the proxy server every 5 seconds with proper cleanup.
 * Handles both live and cached (last-close) responses.
 */
export function useNepseData() {
  const [liveData, setLiveData] = useState<any>(null);
  const [todayPrices, setTodayPrices] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<string>('loading'); // 'live' | 'cache' | 'loading'
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);

      // Fetch live data (NEPSE index)
      const liveRes = await fetch('http://localhost:3001/api/live');
      if (liveRes.ok) {
        const liveJson = await liveRes.json();
        setLiveData(liveJson);
        if (liveJson._meta) {
          setDataSource(liveJson._meta.source);
          setLastUpdated(liveJson._meta.ts);
        }
      }

      // Fetch today's stock prices
      const todayRes = await fetch('http://localhost:3001/api/today-price');
      if (todayRes.ok) {
        const todayJson = await todayRes.json();
        // Normalise: the proxy wraps data in { data: ..., _meta: ... }
        const prices = todayJson.data || todayJson;
        // NEPSE API may return { content: [...] } or a plain array
        const normalised = prices?.content || (Array.isArray(prices) ? prices : prices?.data) || [];
        setTodayPrices(normalised);
        if (todayJson._meta) {
          setDataSource(todayJson._meta.source);
          setLastUpdated(todayJson._meta.ts);
        }
      }

      setLoading(false);
    } catch (err) {
      console.error('Error fetching NEPSE data:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch data immediately on mount (deferred to avoid synchronous state updates in the effect)
    const initTimer = setTimeout(() => {
      void fetchData();
    }, 0);

    // Set up polling interval (5 seconds)
    intervalRef.current = setInterval(() => {
      void fetchData();
    }, 5000);

    // Cleanup interval and initial timer on unmount
    return () => {
      clearTimeout(initTimer);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchData]);

  return {
    liveData,
    todayPrices,
    loading,
    error,
    dataSource,
    lastUpdated,
    refetch: fetchData,
  };
}
