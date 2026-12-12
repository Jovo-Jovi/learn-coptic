import { statSync } from "node:fs";
import { join } from "node:path";
import type { Prayer } from "@/data/schema";

/**
 * A playback plan for one prayer.
 * Returned only when `audio.full` is a local file of at most 120 seconds
 * and every line has a span inside that recording, in stored order.
 * `audio.slow` is ignored. The plan is the src and those spans only.
 */

/** One leading slash, then only letters, digits, `.`, `_`, `-`, and `/`. */
const LOCAL_AUDIO_SRC = /^\/[A-Za-z0-9._/-]+$/;

type PlaybackLine = { id: string; startSec: number; endSec: number };

type PlaybackPlan = { src: string; lines: PlaybackLine[] };

function localAudioSrc(src: string): boolean {
  return (
    LOCAL_AUDIO_SRC.test(src) &&
    !src.includes("//") &&
    !src.includes("..") &&
    !src.includes(":")
  );
}

function publicFileExists(src: string): boolean {
  try {
    return statSync(join(process.cwd(), "public", src.slice(1))).isFile();
  } catch {
    return false;
  }
}

function finiteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function prayerPlayback(
  prayer: Prayer,
  options?: { fileExists?: (src: string) => boolean },
): PlaybackPlan | null {
  const full = prayer.audio?.full;
  if (!full) return null;

  const durationSec = full.durationSec;
  if (!finiteNumber(durationSec) || durationSec <= 0 || durationSec > 120) {
    return null;
  }
  if (!localAudioSrc(full.src)) return null;
  if (!Array.isArray(prayer.lines) || prayer.lines.length === 0) return null;

  const lines: PlaybackLine[] = [];
  for (const line of prayer.lines) {
    if (typeof line.id !== "string" || line.id.length === 0) return null;
    const { startSec, endSec } = line;
    if (!finiteNumber(startSec) || !finiteNumber(endSec)) return null;
    if (startSec >= endSec) return null;
    if (endSec > durationSec) return null;
    const previous = lines[lines.length - 1];
    if (previous && startSec < previous.endSec) return null;
    lines.push({ id: line.id, startSec, endSec });
  }

  const fileExists = options?.fileExists ?? publicFileExists;
  if (fileExists(full.src) !== true) return null;

  return { src: full.src, lines };
}

/** The id whose half-open span contains `timeSec`. A shared boundary is the next line. */
export function activeLineId(
  lines: readonly PlaybackLine[],
  timeSec: number,
): string | null {
  for (const line of lines) {
    if (line.startSec <= timeSec && timeSec < line.endSec) return line.id;
  }
  return null;
}
