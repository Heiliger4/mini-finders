import { useEffect, useState } from "react";

/**
 * State that is still there after a reload, kept in this browser only. `ready` is false until the
 * stored value has been read, so a page does not flash the empty state.
 */
export function useKept<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- only the browser has the stored value */
    try {
      const raw = localStorage.getItem(`finders-${key}`);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {}
    setReady(true);
    /* eslint-enable */
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(`finders-${key}`, JSON.stringify(value));
    } catch {}
  }, [key, value, ready]);
  return [value, setValue, ready] as const;
}
