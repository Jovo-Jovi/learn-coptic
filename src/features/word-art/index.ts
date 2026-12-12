import { statSync } from "node:fs";
import { join } from "node:path";
import { Artwork, type Word } from "@/data/schema";
import { isTeachingSet } from "@/lib/coptic-text";

/**
 * Art for the example cards of one letter page.
 * Shown only when every teaching-set concrete noun in `shown` has a local
 * 800×800 image on disk. One undecided lexicon row, or any noun that fails,
 * hides the whole theme. Drills, names, and other parts of speech are not keys.
 */

const SQUARE = 800;

/** One leading slash, then only letters, digits, `.`, `_`, `-`, and `/`. */
const LOCAL_ART_SRC = /^\/[A-Za-z0-9._/-]+$/;

type ShownRow = Pick<Word, "id" | "kind" | "translit" | "partOfSpeech"> & {
  art?: unknown;
};

export type ThemeArtwork = { src: string; altAr: string };

function localArtSrc(src: string): boolean {
  return (
    LOCAL_ART_SRC.test(src) &&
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

function acceptedArt(
  row: ShownRow,
  fileExists: (src: string) => boolean,
): ThemeArtwork | null {
  const parsed = Artwork.safeParse(row.art);
  if (!parsed.success) return null;
  const { src, width, height, alt } = parsed.data;
  if (width !== SQUARE || height !== SQUARE) return null;
  if (!localArtSrc(src)) return null;
  if (!fileExists(src)) return null;
  return { src, altAr: alt.ar };
}

export function shownThemeArt(
  shown: readonly ShownRow[],
  options?: { fileExists?: (src: string) => boolean },
): Record<string, ThemeArtwork> {
  const undecided = shown.some(
    (row) =>
      isTeachingSet(row) &&
      row.kind === "lexicon" &&
      row.partOfSpeech === undefined,
  );
  if (undecided) return {};

  const nouns = shown.filter(
    (row) =>
      isTeachingSet(row) &&
      row.kind === "lexicon" &&
      row.partOfSpeech === "noun",
  );
  if (nouns.length === 0) return {};

  const fileExists = options?.fileExists ?? publicFileExists;
  const artById: Record<string, ThemeArtwork> = {};
  for (const noun of nouns) {
    const art = acceptedArt(noun, fileExists);
    if (!art) return {};
    artById[noun.id] = art;
  }
  return artById;
}
