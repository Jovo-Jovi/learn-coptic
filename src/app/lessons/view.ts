import type { WordCardModel } from "@/lib/words";

export type LessonExampleView = {
  coptic: string;
  mapped: string | null;
  translationAr: string;
  analysis: string | null;
  letterId: string | null;
  word: WordCardModel | null;
};

export type LessonTableView = {
  id: string;
  captionAr: string | null;
  headers: string[];
  rows: string[][];
};

export type LessonSectionView = {
  id: string;
  titleAr: string;
  ruleAr: string;
  structure: string | null;
  whenAr: string | null;
  notes: string[];
  tables: LessonTableView[];
  examples: LessonExampleView[];
};

export type LessonPageView = {
  levelTitle: string;
  titleAr: string;
  sections: LessonSectionView[];
};
