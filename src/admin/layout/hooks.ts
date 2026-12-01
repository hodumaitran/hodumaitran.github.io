import { useCallback, useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** >= 1024px: the sidebar is docked; below it becomes a drawer. */
export const useIsDesktop = () => useMediaQuery("(min-width: 1024px)");

export const SIDEBAR_KEY = "cms-sidebar-collapsed";

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}

const listeners = new Set<() => void>();

/** Collapsed/expanded preference, persisted in localStorage and shared across components/tabs. */
export function useSidebarCollapsed(): [boolean, (v: boolean) => void] {
  const subscribe = useCallback((cb: () => void) => {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => e.key === SIDEBAR_KEY && cb();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const set = useCallback((v: boolean) => {
    try {
      localStorage.setItem(SIDEBAR_KEY, v ? "1" : "0");
    } catch {
      /* storage unavailable: preference just won't persist */
    }
    listeners.forEach((l) => l());
  }, []);
  return [collapsed, set];
}
