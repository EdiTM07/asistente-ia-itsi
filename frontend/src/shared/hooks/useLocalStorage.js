import { useCallback, useState } from 'react';

/**
 * Persists a JSON-serializable state value in `localStorage`, safely falling back to
 * in-memory state when storage is unavailable (e.g. restricted iframes or private mode).
 * @template T
 * @param {string} key
 * @param {T} initialValue
 * @returns {[T, (value: T | ((prev: T) => T)) => void]}
 */
export function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback(
    (next) => {
      setStoredValue((prev) => {
        const resolved = typeof next === 'function' ? next(prev) : next;
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          // Fallback to in-memory state only
        }
        return resolved;
      });
    },
    [key],
  );

  return [storedValue, setValue];
}
