import type { GrammarPoint, Lesson, Level } from "@/data/schema";
import { isTeachingSet, normalizeCoptic } from "@/lib/coptic-text";
import { getCurriculum } from "@/lib/curriculum";
import { getGrammarRules } from "@/lib/grammar-rules";
import { foldCopticLower } from "@/lib/letters";

/** Level 2 in `curriculum.json`. Missing here is a stop, not a lesson to invent. */
export const GRAMMAR_LEVEL_ID = "level-2-grammar-basics";

export type SectionVisit = "current" | "done" | "locked";

export type InlineWordRow = {
  coptic: string;
  kind: "lexicon" | "drill" | "name";
  published: boolean;
  translit: { ar: string };
  audio: { src: string } | null;
};

export function grammarPointsInOrder(): GrammarPoint[] {
  return getGrammarRules()
    .points.slice()
    .sort((a, b) => a.order - b.order);
}

export function curriculumLessons(): Lesson[] {
  return getCurriculum().levels.flatMap((level) => level.lessons);
}

export function grammarLevel(): Level {
  const level = getCurriculum().levels.find((row) => row.id === GRAMMAR_LEVEL_ID);
  if (!level) {
    throw new Error(`${GRAMMAR_LEVEL_ID} is missing`);
  }
  return level;
}

/**
 * A curriculum lesson is a row only when it is published and every
 * prerequisite id exists and is published.
 */
export function lessonReachable(
  lesson: { id: string; status: Lesson["status"]; requires: readonly string[] },
  lessons: readonly { id: string; status: Lesson["status"] }[],
): boolean {
  if (lesson.status !== "published") return false;
  const byId = new Map(lessons.map((row) => [row.id, row]));
  return lesson.requires.every((id) => byId.get(id)?.status === "published");
}

function clampSection(current: number, sectionCount: number): number {
  if (!Number.isInteger(sectionCount) || sectionCount < 1) return 0;
  if (!Number.isInteger(current) || current < 0) return 0;
  return Math.min(current, sectionCount - 1);
}

/** One section forward. The last section stays put. */
export function advanceStep(current: number, sectionCount: number): number {
  if (!Number.isInteger(sectionCount) || sectionCount < 1) return 0;
  const index = clampSection(current, sectionCount);
  return Math.min(index + 1, sectionCount - 1);
}

/** One section back. The first section stays put. */
export function retreatStep(current: number, sectionCount: number): number {
  if (!Number.isInteger(sectionCount) || sectionCount < 1) return 0;
  const index = clampSection(current, sectionCount);
  return Math.max(index - 1, 0);
}

/** Earlier sections are done, the open one is current, the rest stay locked. */
export function sectionState(index: number, currentIndex: number): SectionVisit {
  if (index < currentIndex) return "done";
  if (index === currentIndex) return "current";
  return "locked";
}

function lessonCopticKey(coptic: string): string {
  return normalizeCoptic(foldCopticLower(coptic));
}

function hasAudioSource(audio: { src: string } | null): boolean {
  return audio != null && audio.src.length > 0;
}

/**
 * The one published teaching-set lexicon or name, with no audio source,
 * whose folded and normalised coptic equals the example. Anything else
 * (a drill, a harvest-only row, unpublished, none, or more than one) is nothing.
 */
export function inlineWord<W extends InlineWordRow>(
  exampleCoptic: string,
  words: readonly W[],
): W | null {
  const key = lessonCopticKey(exampleCoptic);
  const matches = words.filter((word) => {
    if (!word.published) return false;
    if (word.kind !== "lexicon" && word.kind !== "name") return false;
    if (!isTeachingSet(word)) return false;
    if (hasAudioSource(word.audio)) return false;
    return lessonCopticKey(word.coptic) === key;
  });
  return matches.length === 1 ? matches[0] : null;
}
