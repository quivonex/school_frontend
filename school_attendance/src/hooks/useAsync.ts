import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '@/api/errors';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
  setData: (data: T | null) => void;
}

/**
 * Loads data on mount and whenever `deps` change. Ignores replies that arrive after the
 * component unmounted or after a newer request started.
 */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[] = []): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    load()
      .then((value) => {
        if (id === latest.current) setData(value);
      })
      .catch((err: unknown) => {
        if (id === latest.current) setError(errorMessage(err));
      })
      .finally(() => {
        if (id === latest.current) setLoading(false);
      });
    return () => {
      latest.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, loading, error, reload, setData };
}
