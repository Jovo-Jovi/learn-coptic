import type { Metadata } from "next";
import type { Word } from "@/data/schema";
import {
  grammarLevel,
  grammarPointsInOrder,
  pronunciationLesson,
  type PronunciationExampleView,
  type PronunciationLessonView,
} from "@/features/lessons";
import { copticToAthanasiusKey } from "@/lib/letters";
import { publishedWords, toWordCardModel } from "@/lib/words";
import {
  PronunciationReader,
  type PronunciationCopticPaint,
  type PronunciationLine,
  type PronunciationReaderLesson,
  type PronunciationReaderStep,
} from "./reader";

export const metadata: Metadata = {
  title: "النطق واللفظ",
};

function paint(coptic: string): PronunciationCopticPaint {
  return { coptic, mapped: copticToAthanasiusKey(coptic) };
}

/** A missing or empty stored line is omitted. A filled line is copied. */
function storedLine(value: { ar: string } | null): string | null {
  if (value == null || value.ar.length === 0) return null;
  return value.ar;
}

function exampleLine(example: PronunciationExampleView<Word>): PronunciationLine {
  return {
    coptic: paint(example.coptic),
    translitAr: storedLine(example.translit),
    translationAr: storedLine(example.translation),
    letterId: example.letterId,
    word: example.word ? toWordCardModel(example.word) : null,
  };
}

function readerLesson(lesson: PronunciationLessonView<Word>): PronunciationReaderLesson {
  return {
    title: lesson.title,
    hero: paint(lesson.hero),
    steps: lesson.steps.map((step): PronunciationReaderStep => {
      switch (step.id) {
        case "systems":
          return {
            id: step.id,
            title: step.title,
            systems: step.systems.map((system) => ({
              id: system.id,
              titleAr: system.title.ar,
              bodyAr: system.body.ar,
            })),
          };
        case "diphthongs":
          return {
            id: step.id,
            title: step.title,
            diphthongs: step.diphthongs.map((row) => ({
              id: row.id,
              cluster: paint(row.cluster),
              resultAr: row.result.ar,
              letterId: row.letterId,
              word: row.word ? toWordCardModel(row.word) : null,
              examples: row.examples.map(exampleLine),
            })),
          };
        case "jinkim":
          return {
            id: step.id,
            title: step.title,
            bodyAr: step.body.ar,
            examples: step.examples.map(exampleLine),
          };
        case "pitfalls":
          return {
            id: step.id,
            title: step.title,
            pitfalls: step.pitfalls.map((row) => ({
              id: row.id,
              wrongAr: row.wrong.ar,
              rightAr: row.right.ar,
            })),
          };
        case "drills":
          return {
            id: step.id,
            title: step.title,
            drills: step.drills.map(exampleLine),
          };
        default: {
          const unreachable: never = step;
          throw new Error(`unknown pronunciation step ${String(unreachable)}`);
        }
      }
    }),
  };
}

export default function PronunciationPage() {
  const points = grammarPointsInOrder();
  if (points.some((point) => point.id === "pronunciation")) {
    throw new Error(
      `grammar point id pronunciation blocks /lessons/pronunciation: ${points.map((point) => point.id).join(", ")}`,
    );
  }

  const lesson = pronunciationLesson(publishedWords());
  return (
    <PronunciationReader levelTitle={grammarLevel().title.ar} lesson={readerLesson(lesson)} />
  );
}
