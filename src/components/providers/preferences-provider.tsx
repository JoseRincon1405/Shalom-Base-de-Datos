"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  DEFAULT_FONT_SCALE,
  DEFAULT_THEME,
  FONT_SCALE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  isFontScale,
  isTheme,
  type FontScale,
  type Theme,
} from "@/lib/preferences";

type Preferences = {
  theme: Theme;
  fontScale: FontScale;
};

type PreferencesContextValue = Preferences & {
  setTheme: (theme: Theme) => void;
  setFontScale: (fontScale: FontScale) => void;
  reset: () => void;
};

const DEFAULT_PREFERENCES: Preferences = {
  theme: DEFAULT_THEME,
  fontScale: DEFAULT_FONT_SCALE,
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);
const listeners = new Set<() => void>();

let snapshot: Preferences = DEFAULT_PREFERENCES;

function readStoredPreferences(): Preferences {
  try {
    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const storedFontScale = Number(localStorage.getItem(FONT_SCALE_STORAGE_KEY));

    return {
      theme: isTheme(storedTheme) ? storedTheme : DEFAULT_THEME,
      fontScale: isFontScale(storedFontScale)
        ? storedFontScale
        : DEFAULT_FONT_SCALE,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

if (typeof window !== "undefined") {
  snapshot = readStoredPreferences();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return DEFAULT_PREFERENCES;
}

function updatePreferences(next: Preferences) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function applyPreferences({ theme, fontScale }: Preferences) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.setProperty("--font-scale", String(fontScale));
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const preferences = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  useLayoutEffect(() => {
    applyPreferences(snapshot);
  }, []);

  const setTheme = useCallback((theme: Theme) => {
    const next = { ...snapshot, theme };
    updatePreferences(next);
    applyPreferences(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      return;
    }
  }, []);

  const setFontScale = useCallback((fontScale: FontScale) => {
    const next = { ...snapshot, fontScale };
    updatePreferences(next);
    applyPreferences(next);
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, String(fontScale));
    } catch {
      return;
    }
  }, []);

  const reset = useCallback(() => {
    updatePreferences(DEFAULT_PREFERENCES);
    applyPreferences(DEFAULT_PREFERENCES);
    try {
      localStorage.removeItem(THEME_STORAGE_KEY);
      localStorage.removeItem(FONT_SCALE_STORAGE_KEY);
    } catch {
      return;
    }
  }, []);

  const value = useMemo(
    () => ({ ...preferences, setTheme, setFontScale, reset }),
    [preferences, reset, setFontScale, setTheme],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences debe usarse dentro de PreferencesProvider");
  }
  return context;
}
