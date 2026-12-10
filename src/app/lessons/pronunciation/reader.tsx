"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { CopticPaint } from "@/components/CopticPaint";
import { LetterChip } from "@/components/LetterChip";
import { WordCard } from "@/components/WordCard";
import { advanceStep, retreatStep, sectionState } from "@/features/lessons";
import { easternDigits } from "@/lib/letters";
import type { WordCardModel } from "@/lib/words";
import { cn } from "@/lib/utils";
import { ScriptRuns } from "../script-runs";

const controlClass = cn(
  "inline-flex min-h-11 touch-manipulation items-center rounded-full border border-hairline bg-surface px-4 text-base text-text",
  "hover:bg-surface-2 active:opacity-80",
  "focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none",
  "disabled:cursor-not-allowed disabled:opacity-40",
);

export type PronunciationCopticPaint = {
  coptic: string;
  mapped: string | null;
};

export type PronunciationLine = {
  coptic: PronunciationCopticPaint;
  translitAr: string | null;
  translationAr: string | null;
  letterId: string | null;
  word: WordCardModel | null;
};

export type PronunciationDiphthongRow = {
  id: string;
  cluster: PronunciationCopticPaint;
  resultAr: string;
  letterId: string | null;
  word: WordCardModel | null;
  examples: PronunciationLine[];
};

export type PronunciationReaderStep =
  | {
      id: "systems";
      title: string;
      systems: { id: string; titleAr: string; bodyAr: string }[];
    }
  | {
      id: "diphthongs";
      title: string;
      diphthongs: PronunciationDiphthongRow[];
    }
  | {
      id: "jinkim";
      title: string;
      bodyAr: string;
      examples: PronunciationLine[];
    }
  | {
      id: "pitfalls";
      title: string;
      pitfalls: { id: string; wrongAr: string; rightAr: string }[];
    }
  | {
      id: "drills";
      title: string;
      drills: PronunciationLine[];
    };

export type PronunciationReaderLesson = {
  title: string;
  hero: PronunciationCopticPaint;
  steps: PronunciationReaderStep[];
};

function CopticIsolate({
  coptic,
  glyph,
}: {
  coptic: PronunciationCopticPaint;
  glyph: boolean;
}) {
  return (
    <div
      dir="ltr"
      className="w-fit max-w-full min-w-0 [unicode-bidi:isolate] [&_.coptic-paint]:block [&_.coptic-paint]:max-w-full"
    >
      <CopticPaint
        unicode={coptic.coptic}
        mapped={coptic.mapped}
        className={glyph ? "word-coptic text-glyph-word" : "word-coptic"}
      />
    </div>
  );
}

function MatchedWord({ word }: { word: WordCardModel | null }) {
  if (!word) return null;
  return (
    <div className="min-w-0 w-full sm:w-72">
      <WordCard word={word} />
    </div>
  );
}

function LineBlock({ line, chip }: { line: PronunciationLine; chip: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {chip && line.letterId ? <LetterChip id={line.letterId} /> : null}
          <CopticIsolate coptic={line.coptic} glyph={false} />
        </div>
        {line.translitAr ? (
          <p className="mt-3 max-w-prose text-base text-text">
            <ScriptRuns text={line.translitAr} />
          </p>
        ) : null}
        {line.translationAr ? (
          <p
            className={cn(
              "max-w-prose text-base text-text",
              line.translitAr ? "mt-2" : "mt-3",
            )}
          >
            <ScriptRuns text={line.translationAr} />
          </p>
        ) : null}
      </div>
      <MatchedWord word={line.word} />
    </div>
  );
}

function StepBody({ step }: { step: PronunciationReaderStep }) {
  switch (step.id) {
    case "systems":
      return (
        <div className="flex min-w-0 flex-col gap-4">
          {step.systems.map((system) => (
            <div key={system.id} className="max-w-prose">
              <p className="text-base font-semibold text-text">
                <ScriptRuns text={system.titleAr} />
              </p>
              <p className="mt-2 text-base text-text">
                <ScriptRuns text={system.bodyAr} />
              </p>
            </div>
          ))}
        </div>
      );
    case "diphthongs":
      return (
        <div className="flex min-w-0 flex-col gap-6">
          {step.diphthongs.map((row) => (
            <div key={row.id} className="flex min-w-0 flex-col gap-4">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-3">
                    {row.letterId ? <LetterChip id={row.letterId} /> : null}
                    <CopticIsolate coptic={row.cluster} glyph />
                  </div>
                  <p className="mt-3 max-w-prose text-base text-text">
                    <ScriptRuns text={row.resultAr} />
                  </p>
                </div>
                <MatchedWord word={row.word} />
              </div>
              {row.examples.map((line, index) => (
                <LineBlock key={`${row.id}-${index}`} line={line} chip={false} />
              ))}
            </div>
          ))}
        </div>
      );
    case "jinkim":
      return (
        <div className="flex min-w-0 flex-col gap-4">
          <p className="max-w-prose text-base text-text">
            <ScriptRuns text={step.bodyAr} />
          </p>
          {step.examples.map((line, index) => (
            <LineBlock key={`${line.coptic.coptic}-${index}`} line={line} chip />
          ))}
        </div>
      );
    case "pitfalls":
      return (
        <ul className="flex max-w-prose list-none flex-col gap-4">
          {step.pitfalls.map((row) => (
            <li key={row.id} className="flex min-w-0 flex-col gap-2">
              <p className="text-base text-text">
                <span className="font-semibold">غلط</span>{" "}
                <ScriptRuns text={row.wrongAr} />
              </p>
              <p className="text-base text-text">
                <span className="font-semibold">صح</span>{" "}
                <ScriptRuns text={row.rightAr} />
              </p>
            </li>
          ))}
        </ul>
      );
    case "drills":
      return (
        <div className="flex min-w-0 flex-col gap-4">
          {step.drills.map((line, index) => (
            <LineBlock key={`${line.coptic.coptic}-${index}`} line={line} chip />
          ))}
        </div>
      );
    default: {
      const unreachable: never = step;
      throw new Error(`unknown pronunciation step ${String(unreachable)}`);
    }
  }
}

export function PronunciationReader({
  levelTitle,
  lesson,
}: {
  levelTitle: string;
  lesson: PronunciationReaderLesson;
}) {
  const count = lesson.steps.length;
  const [current, setCurrent] = useState(0);
  const [moved, setMoved] = useState(false);
  const last = Math.max(count - 1, 0);

  function stepTo(next: number) {
    setMoved(true);
    setCurrent(next);
  }

  return (
    <article className="w-full min-w-0 py-8">
      <p className="mb-6">
        <Link
          href="/lessons"
          className="inline-flex min-h-11 touch-manipulation items-center text-sm text-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
        >
          {levelTitle}
        </Link>
      </p>
      <h1 className="text-xl font-semibold text-balance text-text">{lesson.title}</h1>
      <div
        dir="ltr"
        className="mt-4 max-w-full min-w-0 [unicode-bidi:isolate] [&_.coptic-paint]:block [&_.coptic-paint]:max-w-full"
      >
        <CopticPaint
          unicode={lesson.hero.coptic}
          mapped={lesson.hero.mapped}
          className="word-coptic text-glyph-word"
        />
      </div>
      <ol className="mt-8 flex list-none flex-col gap-6">
        {lesson.steps.map((step, index) => {
          const state = sectionState(index, current);
          return (
            <li
              key={step.id}
              aria-current={state === "current" ? "step" : undefined}
              className={cn("min-w-0", state === "current" && "card-face px-4 py-5")}
            >
              <div
                className="flex min-w-0 items-baseline gap-3"
                aria-live={state === "current" ? "polite" : undefined}
              >
                <span className="text-sm text-text-dim">{easternDigits(index + 1)}</span>
                <span className="min-w-0 flex-1 text-lg font-semibold text-text">
                  <ScriptRuns text={step.title} />
                </span>
                {state === "done" ? (
                  <span className="shrink-0 text-sm text-text-dim">خلّص</span>
                ) : null}
                {state === "locked" ? (
                  <span className="shrink-0 text-sm text-text-dim">لسه</span>
                ) : null}
              </div>
              {state === "current" ? (
                <>
                  <motion.div
                    key={step.id}
                    initial={moved ? { opacity: 1, y: 8 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-4 min-w-0"
                  >
                    <StepBody step={step} />
                  </motion.div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      className={controlClass}
                      disabled={current === 0}
                      onClick={() => stepTo(retreatStep(current, count))}
                    >
                      اللي قبله
                    </button>
                    <button
                      type="button"
                      className={cn(controlClass, "font-semibold")}
                      data-lesson-next=""
                      disabled={current === last}
                      onClick={() => stepTo(advanceStep(current, count))}
                    >
                      اللي بعده
                    </button>
                  </div>
                </>
              ) : null}
            </li>
          );
        })}
      </ol>
    </article>
  );
}
