"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/theme";

type Mode = "light" | "dark";

function readMode(): Mode {
  return document.documentElement.classList.contains("light") ? "light" : "dark";
}

function serverMode(): Mode {
  return "dark";
}

const themeListeners = new Set<() => void>();

function subscribeTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

function emitTheme(): void {
  for (const listener of themeListeners) listener();
}

export function ThemeToggle({ mode: modeProp }: { mode?: Mode } = {}) {
  const stored = useSyncExternalStore(subscribeTheme, readMode, serverMode);
  const mode = modeProp ?? stored;

  function toggle() {
    const next: Mode = readMode() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* private mode */
    }
    emitTheme();
  }

  const label = mode === "dark" ? "فاتح" : "داكن";
  const aria = mode === "dark" ? "التبديل إلى فاتح" : "التبديل إلى داكن";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={aria}
      className="min-h-11 min-w-14 rounded-full px-3 text-sm text-text focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
    >
      {label}
    </button>
  );
}
