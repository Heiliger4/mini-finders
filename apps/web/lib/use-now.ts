import { useSyncExternalStore } from "react";

// The moment this page was opened, read once in the browser. While the server renders, and while
// the browser takes the page over, it is null: so anything drawn from today's date is drawn only
// in the browser, and the two never disagree.
let opened = 0;
const subscribe = () => () => {};
const snapshot = () => opened || (opened = Date.now());
const serverSnapshot = () => null;

export function useNow(): number | null {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
