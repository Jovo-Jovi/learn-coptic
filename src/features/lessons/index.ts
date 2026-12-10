import type { GrammarPoint, Lesson, Level } from "@/data/schema";
import { isTeachingSet, normalizeCoptic } from "@/lib/coptic-text";
import { getCurriculum } from "@/lib/curriculum";
import { getGrammarRules } from "@/lib/grammar-rules";
import { foldCopticLower, getLetterByGlyph } from "@/lib/letters";
import { getPronunciation } from "@/lib/pronunciation";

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

type ArabicSource = {
  ar?: string | null;
  en?: string;
  fr?: string;
};

type ExampleSource = {
  coptic: string;
  translit?: ArabicSource | null;
  translation?: ArabicSource | null;
  wordId?: string;
};

type PronunciationLessonSource = {
  systems: readonly {
    id: string;
    title: ArabicSource;
    body: ArabicSource;
  }[];
  diphthongs: readonly {
    id: string;
    cluster: string;
    result: ArabicSource;
    examples: readonly ExampleSource[];
  }[];
  pitfalls: readonly {
    id: string;
    wrong: ArabicSource;
    right: ArabicSource;
  }[];
  marks: readonly {
    id: string;
    title: ArabicSource;
    body: ArabicSource;
    examples: readonly ExampleSource[];
  }[];
  drills: readonly ExampleSource[];
};

export type PronunciationArabic = {
  ar: string;
};

export type PronunciationExampleView<W extends InlineWordRow> = {
  coptic: string;
  translit: PronunciationArabic | null;
  translation: PronunciationArabic | null;
  letterId: string | null;
  /** The caller's `inlineWord` row, or null. `wordId` is not copied. */
  word: W | null;
};

export type PronunciationDiphthongView<W extends InlineWordRow> = {
  id: string;
  cluster: string;
  result: PronunciationArabic;
  letterId: string | null;
  word: W | null;
  examples: PronunciationExampleView<W>[];
};

export type PronunciationSystemsStep = {
  id: "systems";
  title: string;
  systems: {
    id: string;
    title: PronunciationArabic;
    body: PronunciationArabic;
  }[];
};

export type PronunciationDiphthongsStep<W extends InlineWordRow> = {
  id: "diphthongs";
  title: string;
  diphthongs: PronunciationDiphthongView<W>[];
};

export type PronunciationJinkimStep<W extends InlineWordRow> = {
  id: "jinkim";
  title: string;
  body: PronunciationArabic;
  examples: PronunciationExampleView<W>[];
};

export type PronunciationPitfallsStep = {
  id: "pitfalls";
  title: string;
  pitfalls: {
    id: string;
    wrong: PronunciationArabic;
    right: PronunciationArabic;
  }[];
};

export type PronunciationDrillsStep<W extends InlineWordRow> = {
  id: "drills";
  title: string;
  drills: PronunciationExampleView<W>[];
};

export type PronunciationLessonView<W extends InlineWordRow> = {
  title: string;
  hero: string;
  steps: [
    PronunciationSystemsStep,
    PronunciationDiphthongsStep<W>,
    PronunciationJinkimStep<W>,
    PronunciationPitfallsStep,
    PronunciationDrillsStep<W>,
  ];
};

function requiredArabic(value: ArabicSource | null | undefined): PronunciationArabic {
  if (value == null || typeof value.ar !== "string") {
    throw new Error("pronunciation lesson: a stored Arabic field is missing");
  }
  return { ar: value.ar };
}

function optionalArabic(
  value: ArabicSource | null | undefined,
): PronunciationArabic | null {
  if (value == null || typeof value.ar !== "string") return null;
  return { ar: value.ar };
}

function storedCoptic(value: unknown): string {
  if (typeof value !== "string") {
    throw new Error("pronunciation lesson: a stored Coptic string is missing");
  }
  return value;
}

function storedExamples(value: readonly ExampleSource[] | undefined): readonly ExampleSource[] {
  if (!Array.isArray(value)) {
    throw new Error("pronunciation lesson: a stored list is missing");
  }
  return value;
}

/** First code point that is a stored letter. A mark or a space does not resolve. */
function letterIdFor(coptic: string): string | null {
  for (const ch of coptic) {
    const letter = getLetterByGlyph(ch);
    if (letter) return letter.id;
  }
  return null;
}

function exampleView<W extends InlineWordRow>(
  example: ExampleSource,
  words: readonly W[],
): PronunciationExampleView<W> {
  const coptic = storedCoptic(example.coptic);
  return {
    coptic,
    translit: optionalArabic(example.translit),
    translation: optionalArabic(example.translation),
    letterId: letterIdFor(coptic),
    word: inlineWord(coptic, words),
  };
}

function diphthongView<W extends InlineWordRow>(
  row: PronunciationLessonSource["diphthongs"][number],
  words: readonly W[],
): PronunciationDiphthongView<W> {
  const cluster = storedCoptic(row.cluster);
  return {
    id: row.id,
    cluster,
    result: requiredArabic(row.result),
    letterId: letterIdFor(cluster),
    word: inlineWord(cluster, words),
    examples: storedExamples(row.examples).map((example) => exampleView(example, words)),
  };
}

function assertPronunciationLesson(file: PronunciationLessonSource): void {
  if (
    !Array.isArray(file.systems) ||
    file.systems.length !== 2 ||
    file.systems[0]?.id !== "church-modern" ||
    file.systems[1]?.id !== "old-bohairic"
  ) {
    throw new Error("pronunciation lesson: systems must be church-modern then old-bohairic");
  }
  if (
    !Array.isArray(file.marks) ||
    file.marks.length === 0 ||
    file.marks.some((mark) => mark?.id !== "jinkim")
  ) {
    throw new Error(
      "pronunciation lesson: the jinkim mark is missing or another mark is present",
    );
  }
  if (
    !Array.isArray(file.diphthongs) ||
    file.diphthongs.length === 0 ||
    !Array.isArray(file.pitfalls) ||
    file.pitfalls.length === 0 ||
    !Array.isArray(file.drills) ||
    file.drills.length === 0
  ) {
    throw new Error(
      "pronunciation lesson: diphthongs, pitfalls, and drills must each be non-empty",
    );
  }
}

/**
 * Stepped lesson for `/lessons/pronunciation`. Copies the committed file.
 * `spellList` is not read. Pass `file` to read that object; otherwise
 * `getPronunciation()`. Throws instead of returning a partial lesson.
 */
export function pronunciationLesson<W extends InlineWordRow>(
  words: readonly W[],
  file?: PronunciationLessonSource,
): PronunciationLessonView<W> {
  const source = file ?? getPronunciation();
  assertPronunciationLesson(source);
  const mark = source.marks.find((row) => row.id === "jinkim");
  const hero = source.diphthongs[0];
  if (!mark || !hero) {
    throw new Error(
      "pronunciation lesson: the jinkim mark is missing or another mark is present",
    );
  }

  return {
    title: "النطق واللفظ",
    hero: storedCoptic(hero.cluster),
    steps: [
      {
        id: "systems",
        title: "النظامين",
        systems: source.systems.map((system) => ({
          id: system.id,
          title: requiredArabic(system.title),
          body: requiredArabic(system.body),
        })),
      },
      {
        id: "diphthongs",
        title: "الحروف مع بعض",
        diphthongs: source.diphthongs.map((row) => diphthongView(row, words)),
      },
      {
        id: "jinkim",
        title: requiredArabic(mark.title).ar,
        body: requiredArabic(mark.body),
        examples: storedExamples(mark.examples).map((example) => exampleView(example, words)),
      },
      {
        id: "pitfalls",
        title: "غلط وصح",
        pitfalls: source.pitfalls.map((row) => ({
          id: row.id,
          wrong: requiredArabic(row.wrong),
          right: requiredArabic(row.right),
        })),
      },
      {
        id: "drills",
        title: "تمارين القراءة",
        drills: source.drills.map((drill) => exampleView(drill, words)),
      },
    ],
  };
}
