"use client";

import { useEffect, useRef, useState } from "react";
import type { Prayer } from "@/data/schema";
import { CopticPaint } from "@/components/CopticPaint";
import { SpeakLines } from "@/components/SpeakLines";
import { highlightKey, splitHighlight } from "@/lib/arabic-highlight";
import { copticToAthanasiusKey } from "@/lib/letters";
import type { LearnerSpeak } from "@/lib/pronounce";
import { cn } from "@/lib/utils";

const ROLE_AR: Record<Prayer["lines"][number]["role"], string | null> = {
  priest: "الكاهن",
  deacon: "الشماس",
  congregation: "الشعب",
  narration: null,
  none: null,
};

const controlFocus =
  "focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none";

type PlaybackPlan = {
  src: string;
  lines: { id: string; startSec: number; endSec: number }[];
};

function TranslationAr({
  text,
  highlight,
  onSeek,
}: {
  text: string;
  highlight: string | null;
  onSeek: (() => void) | null;
}) {
  const parts = highlight ? splitHighlight(text, highlight) : null;
  const body = parts ? (
    <>
      {parts.before}
      <mark className="prayer-hl rounded-sm px-0.5">{parts.match}</mark>
      {parts.after}
    </>
  ) : (
    text
  );
  if (onSeek) {
    return (
      <button
        type="button"
        dir="rtl"
        onClick={onSeek}
        className={cn(
          "mt-3 block min-h-11 w-full text-start text-base text-text",
          controlFocus,
        )}
      >
        {body}
      </button>
    );
  }
  if (!parts) {
    return (
      <p dir="rtl" className="mt-3 text-base text-text">
        {text}
      </p>
    );
  }
  return (
    <p dir="rtl" className="mt-3 text-base text-text">
      {parts.before}
      <mark className="prayer-hl rounded-sm px-0.5">{parts.match}</mark>
      {parts.after}
    </p>
  );
}

/** The plan span that contains `timeSec`. A shared boundary is the next line. */
function spanIdAt(lines: PlaybackPlan["lines"], timeSec: number): string | null {
  for (const line of lines) {
    if (line.startSec <= timeSec && timeSec < line.endSec) return line.id;
  }
  return null;
}

export function PrayerReader({
  prayer,
  playback,
  highlights,
  captions = {},
  speaks = {},
}: {
  prayer: Prayer;
  playback: PlaybackPlan | null;
  highlights: Record<string, string>;
  captions?: Record<string, string>;
  speaks?: Record<string, LearnerSpeak>;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [open, setOpen] = useState<{ lineId: string; index: number } | null>(
    null,
  );

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function toggle() {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      return;
    }
    void el.play().catch(() => {
      setPlaying(false);
    });
  }

  function onTimeUpdate() {
    const el = audioRef.current;
    if (!playback || !el) return;
    setActiveId(spanIdAt(playback.lines, el.currentTime));
  }

  function seek(lineId: string) {
    const el = audioRef.current;
    const span = playback?.lines.find((line) => line.id === lineId);
    if (!el || !span) return;
    el.currentTime = span.startSec;
  }

  const list = (
    <ol className="mt-8 flex list-none flex-col gap-6 p-0">
      {prayer.lines.map((line) => {
        const role = ROLE_AR[line.role];
        const tokens = line.tokens;
        const active = playback !== null && activeId === line.id;
        return (
          <li
            key={line.id}
            className={active ? "card-face px-4 py-5 prayer-hl" : "card-face px-4 py-5"}
          >
            {role ? (
              <p className="mb-3 text-xs font-semibold text-text-dim">{role}</p>
            ) : null}
            {tokens.length > 0 ? (
              <p className="flex flex-wrap gap-x-2 gap-y-2" dir="ltr">
                {tokens.map((token, index) => {
                  const selected =
                    open?.lineId === line.id && open.index === index;
                  return (
                    <button
                      key={`${line.id}-${index}`}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setOpen((prev) =>
                          prev?.lineId === line.id && prev.index === index
                            ? null
                            : { lineId: line.id, index },
                        );
                      }}
                      className={cn(
                        "inline-flex min-h-11 items-center rounded-lg px-1 text-start",
                        controlFocus,
                        selected ? "prayer-hl" : null,
                      )}
                    >
                      <CopticPaint
                        unicode={token.coptic}
                        mapped={copticToAthanasiusKey(token.coptic)}
                        className="word-coptic text-[1.65rem] leading-snug"
                      />
                    </button>
                  );
                })}
              </p>
            ) : (
              <CopticPaint
                unicode={line.coptic}
                mapped={copticToAthanasiusKey(line.coptic)}
                className="word-coptic text-[1.65rem] leading-snug"
              />
            )}
            {line.translit.ar ? (
              <p className="mt-3 text-sm text-text-dim">{line.translit.ar}</p>
            ) : null}
            <TranslationAr
              text={line.translation.ar}
              highlight={
                open?.lineId === line.id
                  ? (highlights[highlightKey(line.id, open.index)] ?? null)
                  : null
              }
              onSeek={playback ? () => seek(line.id) : null}
            />
            {open?.lineId === line.id ? (
              <div className="mt-2 flex flex-col gap-1">
                {captions[highlightKey(line.id, open.index)] ? (
                  <p className="text-base font-semibold text-text">
                    {captions[highlightKey(line.id, open.index)]}
                  </p>
                ) : (
                  <p className="text-sm text-text-dim">
                    مفيش معنى في القاموس للكلمة دي بعد.
                  </p>
                )}
                <SpeakLines
                  speak={
                    speaks[highlightKey(line.id, open.index)] ?? {
                      text: null,
                      notes: [],
                    }
                  }
                />
              </div>
            ) : null}
            {line.translation.en ? (
              <p className="mt-1 text-sm text-text-dim" dir="ltr">
                {line.translation.en}
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );

  if (!playback) return list;

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        className={cn(
          "mt-8 inline-flex min-h-11 items-center rounded-full border border-hairline bg-surface-2 px-4 text-sm text-text",
          controlFocus,
        )}
      >
        {playing ? "وقف" : "اسمع"}
      </button>
      <audio
        ref={audioRef}
        src={playback.src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={onTimeUpdate}
      />
      {list}
    </>
  );
}
