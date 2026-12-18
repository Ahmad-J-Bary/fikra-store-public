import { useCallback, useState } from "react";

/**
 * Admin list choices (filters, columns) are kept in the browser, under their
 * own key. Signing out removes the app session state only, so these choices
 * stay until the admin changes them again.
 */
const PREFIX = "fikra-admin-prefs:";

function readPref<T>(key: string, initial: T): T {
  if (typeof window === "undefined") return initial;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return initial;
    const parsed: unknown = JSON.parse(raw);
    // A saved object may miss keys added later: fill them from the defaults.
    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      initial &&
      typeof initial === "object" &&
      !Array.isArray(initial)
    ) {
      return { ...(initial as object), ...(parsed as object) } as T;
    }
    return parsed as T;
  } catch {
    return initial;
  }
}

export function useAdminPref<T>(
  key: string,
  initial: T,
): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => readPref(key, initial));

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (current: T) => T)(prev) : next;
        try {
          window.localStorage.setItem(PREFIX + key, JSON.stringify(resolved));
        } catch {
          // Keep the choice in memory when storage is blocked or full.
        }
        return resolved;
      });
    },
    [key],
  );

  return [value, update];
}
