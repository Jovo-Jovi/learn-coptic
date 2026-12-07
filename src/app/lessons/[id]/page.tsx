import type { Metadata } from "next";
import type { GrammarSection } from "@/data/schema";
import { notFound } from "next/navigation";
import {
  grammarLevel,
  grammarPointsInOrder,
  inlineWord,
} from "@/features/lessons";
import { copticToAthanasiusKey, getLetterByGlyph } from "@/lib/letters";
import { publishedWords, toWordCardModel } from "@/lib/words";
import { LessonReader } from "./lesson-reader";
import type { LessonExampleView, LessonPageView, LessonSectionView } from "../view";

export const dynamicParams = false;

export async function generateStaticParams() {
  return grammarPointsInOrder().map((point) => ({ id: point.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const point = grammarPointsInOrder().find((row) => row.id === id);
  if (!point) notFound();
  return { title: point.title.ar };
}

function firstLetterId(coptic: string): string | null {
  for (const ch of coptic) {
    const letter = getLetterByGlyph(ch);
    if (letter) return letter.id;
  }
  return null;
}

function exampleView(
  example: GrammarSection["examples"][number],
  index: number,
  words: ReturnType<typeof publishedWords>,
): LessonExampleView {
  const match = inlineWord(example.coptic, words);
  return {
    coptic: example.coptic,
    mapped: copticToAthanasiusKey(example.coptic),
    translationAr: example.translation.ar,
    analysis: example.analysis ?? null,
    letterId: index === 0 ? firstLetterId(example.coptic) : null,
    word: match ? toWordCardModel(match) : null,
  };
}

function sectionView(
  section: GrammarSection,
  words: ReturnType<typeof publishedWords>,
): LessonSectionView {
  return {
    id: section.id,
    titleAr: section.title.ar,
    ruleAr: section.rule.ar,
    structure: section.structure ?? null,
    whenAr: section.when?.ar ?? null,
    notes: section.notes,
    tables: section.tables.map((table) => ({
      id: table.id,
      captionAr: table.caption?.ar ?? null,
      headers: table.headers,
      rows: table.rows,
    })),
    examples: section.examples.map((example, index) => exampleView(example, index, words)),
  };
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const point = grammarPointsInOrder().find((row) => row.id === id);
  if (!point) notFound();

  const words = publishedWords();
  const lesson: LessonPageView = {
    levelTitle: grammarLevel().title.ar,
    titleAr: point.title.ar,
    sections: point.sections.map((section) => sectionView(section, words)),
  };

  return <LessonReader lesson={lesson} />;
}
