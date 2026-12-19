/**
 * Theme Persistence Hook (`frontend/src/hooks/useTheme.ts`)
 * =========================================================
 *
 * Overview:
 * Manages the Dark (obsidian-green + lime, default) and Light (editorial
 * off-white) theme state for **What Got Lost?**. Persists user preference in
 * `localStorage` under `wgl-theme` and toggles the `.dark` class on
 * `document.documentElement` so Tailwind `dark:*` utilities and CSS custom
 * properties stay synchronized.
 *
 * Use Cases:
 * 1. Default Dark Launch: Initializes in `"dark"` mode unless the user
 *    previously chose `"light"` in `localStorage`.
 * 2. Header Theme Toggle: Exposes `theme` and `toggleTheme()` for the compact
 *    Sun / Moon button in `StageStepper`.
 */

import { useCallback, useEffect, useState } from "react";
import { logFunctionCall } from "../utils/logger";

export type ThemeMode = "dark" | "light";

const THEME_STORAGE_KEY = "wgl-theme";

/**
 * Read the persisted theme from `localStorage`, defaulting to `"dark"`.
 */
function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "dark";
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark") {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts
  }
  return "dark";
}

/**
 * Subscribe to and toggle the application's dark/light theme.
 */
export function useTheme(): {
  theme: ThemeMode;
  toggleTheme: () => void;
} {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  /**
   * Toggle between `"dark"` and `"light"` modes.
   */
  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "dark" ? "light" : "dark";
      logFunctionCall("useTheme.toggleTheme", { from: prev, to: next });
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
