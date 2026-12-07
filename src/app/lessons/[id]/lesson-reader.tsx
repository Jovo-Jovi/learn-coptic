"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { CopticPaint } from "@/components/CopticPaint";
import { LetterChip } from "@/components/LetterChip";
import { WordCard } from "@/components/WordCard";
import { advanceStep, retreatStep, sectionState } from "@/features/lessons";
import { easternDigits } from "@/lib/letters";
import { cn } from "@/lib/utils";
import { GrammarTable } from "../grammar-table";
import { largestCopticRun, type LargeCoptic } from "../split-script-runs";
import { ScriptRuns } from "../script-runs";
import type { LessonExampleView, LessonPageView, LessonSectionView } from "../view";

const controlClass = cn(
  "inline-flex min-h-11 touch-manipulation items-center rounded-full border border-hairline bg-surface px-4 text-base text-text",
  "hover:bg-surface-2 active:opacity-80",
  "focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none",
  "disabled:cursor-not-allowed disabled:opacity-40",
);

function sectionMark(section: LessonSectionView): LargeCoptic | null {
  if (section.examples.length > 0) return null;
  const fields: { field: string; text: string }[] = [
    { field: "title", text: section.titleAr },
    { field: "rule", text: section.ruleAr },
  ];
  if (section.structure) fields.push({ field: "structure", text: section.structure });
  if (section.whenAr) fields.push({ field: "when", text: section.whenAr });
  section.notes.forEach((note, index) => {
    fields.push({ field: `note-${index}`, text: note });
  });
  for (const table of section.tables) {
    if (table.captionAr) fields.push({ field: `caption:${table.id}`, text: table.captionAr });
    table.headers.forEach((header, index) => {
      fields.push({ field: `header:${table.id}:${index}`, text: header });
    });
    table.rows.forEach((row, rowIndex) => {
      row.forEach((cell, cellIndex) => {
        fields.push({
          field: `cell:${table.id}:${rowIndex}:${cellIndex}`,
          text: cell,
        });
      });
    });
  }
  return largestCopticRun(fields);
}

function runAt(mark: LargeCoptic | null, field: string): number {
  return mark?.field === field ? mark.run : -1;
}

function LessonExample({ example }: { example: LessonExampleView }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          {example.letterId ? <LetterChip id={example.letterId} /> : null}
          <div
            dir="ltr"
            className="min-w-0 flex-1 [unicode-bidi:isolate] [&_.coptic-paint]:block [&_.coptic-paint]:max-w-full"
          >
            <CopticPaint
              unicode={example.coptic}
              mapped={example.mapped}
              className="word-coptic text-glyph-word"
            />
          </div>
        </div>
        <p className="mt-3 text-base text-text">
          <ScriptRuns text={example.translationAr} />
        </p>
        {example.analysis ? (
          <p className="mt-2 max-w-prose text-base text-text">
            <ScriptRuns text={example.analysis} />
          </p>
        ) : null}
      </div>
      {example.word ? (
        <div className="min-w-0 w-full sm:w-72">
          <WordCard word={example.word} />
        </div>
      ) : null}
    </div>
  );
}

function SectionBody({ section }: { section: LessonSectionView }) {
  const mark = sectionMark(section);

  return (
    <div className="mt-4 flex min-w-0 flex-col gap-4">
      <p className="max-w-prose text-base text-text">
        <ScriptRuns text={section.ruleAr} largeRunIndex={runAt(mark, "rule")} />
      </p>
      {section.structure ? (
        <p className="max-w-prose text-base text-text">
          <ScriptRuns text={section.structure} largeRunIndex={runAt(mark, "structure")} />
        </p>
      ) : null}
      {section.whenAr ? (
        <p className="max-w-prose text-base text-text">
          <ScriptRuns text={section.whenAr} largeRunIndex={runAt(mark, "when")} />
        </p>
      ) : null}
      {section.examples.map((example, index) => (
        <LessonExample key={`${section.id}-${index}`} example={example} />
      ))}
      {section.notes.length > 0 ? (
        <ul className="flex max-w-prose list-none flex-col gap-2">
          {section.notes.map((note, index) => (
            <li key={`${section.id}-note-${index}`} className="text-base text-text">
              <ScriptRuns text={note} largeRunIndex={runAt(mark, `note-${index}`)} />
            </li>
          ))}
        </ul>
      ) : null}
      {section.tables.map((table) => (
        <GrammarTable key={table.id} table={table} mark={mark} />
      ))}
    </div>
  );
}

export function LessonReader({ lesson }: { lesson: LessonPageView }) {
  const count = lesson.sections.length;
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
          className="inline-flex min-h-11 items-center text-sm text-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
        >
          {lesson.levelTitle}
        </Link>
      </p>
      <h1 className="text-xl font-semibold text-balance text-text">{lesson.titleAr}</h1>
      <ol className="mt-8 flex list-none flex-col gap-6">
        {lesson.sections.map((section, index) => {
          const state = sectionState(index, current);
          const mark = state === "current" ? sectionMark(section) : null;
          return (
            <li
              key={section.id}
              aria-current={state === "current" ? "step" : undefined}
              className={cn(
                "min-w-0",
                state === "current" && "card-face px-4 py-5",
              )}
            >
              <div
                className="flex min-w-0 items-baseline gap-3"
                aria-live={state === "current" ? "polite" : undefined}
              >
                <span className="text-sm text-text-dim">{easternDigits(index + 1)}</span>
                <span className="min-w-0 flex-1 text-lg font-semibold text-text">
                  <ScriptRuns
                    text={section.titleAr}
                    largeRunIndex={runAt(mark, "title")}
                  />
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
                    key={section.id}
                    initial={moved ? { opacity: 1, y: 8 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    className="min-w-0"
                  >
                    <SectionBody section={section} />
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
