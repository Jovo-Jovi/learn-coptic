"use client";

import { useId, useSyncExternalStore } from "react";
import {
  COPTIC_FONT_KEY,
  isCopticFace,
  type CopticFace,
} from "@/lib/theme";

const FACES: readonly { value: CopticFace; label: string }[] = [
  { value: "serif", label: "سيريف" },
  { value: "sans", label: "سانس" },
  { value: "athanasius", label: "أثناسيوس" },
];

function readFace(): CopticFace {
  const value = document.documentElement.getAttribute("data-coptic-font");
  return value && isCopticFace(value) ? value : "serif";
}

function serverFace(): CopticFace {
  return "serif";
}

const fontListeners = new Set<() => void>();

function subscribeFont(listener: () => void): () => void {
  fontListeners.add(listener);
  return () => {
    fontListeners.delete(listener);
  };
}

function emitFont(): void {
  for (const listener of fontListeners) listener();
}

export function FontSelect() {
  const face = useSyncExternalStore(subscribeFont, readFace, serverFace);
  const nameId = useId();
  const visible = FACES.find((row) => row.value === face)?.label ?? "سيريف";

  function onChange(next: CopticFace) {
    document.documentElement.setAttribute("data-coptic-font", next);
    try {
      localStorage.setItem(COPTIC_FONT_KEY, next);
    } catch {
      /* private mode */
    }
    emitFont();
  }

  return (
    <label className="flex min-h-11 items-center">
      <span id={nameId} className="sr-only">
        خط الحروف القبطية، {visible}
      </span>
      <select
        aria-labelledby={nameId}
        value={face}
        onChange={(event) => {
          const value = event.target.value;
          if (isCopticFace(value)) onChange(value);
        }}
        className="min-h-11 w-[8.5rem] rounded-full border border-hairline bg-surface-2 px-3 text-sm text-text focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
      >
        {FACES.map((row) => (
          <option key={row.value} value={row.value}>
            {row.label}
          </option>
        ))}
      </select>
    </label>
  );
}
