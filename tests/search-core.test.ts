import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  glossTokens,
  hydrateRecord,
  normalizeArabic,
  rankSearch,
  type SearchRecord,
} from "../src/lib/search-core";

test("normalizeArabic applies the documented folds", () => {
  assert.equal(normalizeArabic("\u0628\u064B\u065F"), "\u0628");
  assert.equal(normalizeArabic("\u0628\u0670"), "\u0628");
  assert.equal(normalizeArabic("\u0628\u06D6\u06ED"), "\u0628");
  assert.equal(normalizeArabic("\u0628\u0640\u0628"), "\u0628\u0628");
  assert.equal(normalizeArabic("\u0623\u0625\u0622\u0671"), "\u0627\u0627\u0627\u0627");
  assert.equal(normalizeArabic("\u0649"), "\u064A");
  assert.equal(normalizeArabic("\u0629"), "\u0647");
  assert.equal(normalizeArabic("\u0624"), "\u0648");
  assert.equal(normalizeArabic("\u0626"), "\u064A");
  assert.equal(normalizeArabic("  \u0628   \u062A  "), "\u0628 \u062A");
});

test("glossTokens splits, drops empties, and keeps the first repeat", () => {
  const totGloss = storedWord("tot").meaning.ar;
  const kotGloss = storedWord("kot").meaning.ar;
  // Hand fold of دائرة (U+0626 → ي, U+0629 → ه). يد has no fold.
  const tokens = glossTokens(`${totGloss}،${totGloss},;/${kotGloss}،`);

  assert.deepEqual(tokens, ["\u064A\u062F", "\u062F\u0627\u064A\u0631\u0647"]);
});

test("rankSearch ignores a blank query", () => {
  const row = searchRecord(storedWord("tot"), "tot");
  let calls = 0;
  const fuse = () => {
    calls += 1;
    return [{ item: row }];
  };

  assert.deepEqual(rankSearch("", [row], fuse), []);
  assert.deepEqual(rankSearch(" \t ", [row], fuse), []);
  assert.equal(calls, 0);
});

test("a Coptic query ranks before a fuse-only hit", () => {
  const tot = storedWord("tot");
  const copticHit = searchRecord(tot, "tot");
  const fuseOnly = searchRecord(storedWord("kot"), "kot");
  const ranked = rankSearch(tot.coptic, [fuseOnly, copticHit], () => [{ item: fuseOnly }]);

  assert.deepEqual(
    ranked.map((row) => row.id),
    ["tot", "kot"],
  );
});

test("an exact token and a two-character prefix match", () => {
  const tot = storedWord("tot");
  const kot = storedWord("kot");
  const totRow = searchRecord(tot, "tot");
  const kotRow = searchRecord(kot, "kot");
  // يد (U+064A U+062F) has no fold and stays two characters.
  const exactQuery = "\u064A\u062F";
  // First two characters of دائرة.
  const prefixQuery = "\u062F\u0627";
  const fuse = () => [];

  assert.equal(tot.meaning.ar, exactQuery);
  assert.equal([...kot.meaning.ar].slice(0, 2).join(""), prefixQuery);
  assert.deepEqual(
    rankSearch(exactQuery, [kotRow, totRow], fuse).map((row) => row.id),
    ["tot"],
  );
  assert.deepEqual(
    rankSearch(prefixQuery, [totRow, kotRow], fuse).map((row) => row.id),
    ["kot"],
  );
});

test("a one-character Arabic query does not call fuse", () => {
  const tot = storedWord("tot");
  const query = "\u064A";
  const fuseOnly = searchRecord(storedWord("kot"), "fuse-only");
  let calls = 0;
  const ranked = rankSearch(query, [searchRecord(tot, "tot")], () => {
    calls += 1;
    return [{ item: fuseOnly }];
  });

  assert.equal([...tot.meaning.ar][0], query);
  assert.equal(calls, 0);
  assert.deepEqual(ranked, []);
});

test("rankSearch returns one row for a repeated type and id", () => {
  const tot = storedWord("tot");
  const row = searchRecord(tot, "tot");
  const again: SearchRecord = { ...row };
  let calls = 0;
  const ranked = rankSearch(tot.coptic, [row], () => {
    calls += 1;
    return [{ item: again }];
  });

  assert.equal(calls, 1);
  assert.equal(ranked.length, 1);
  assert.equal(ranked[0], row);
});

test("rankSearch returns 40 from 41 matching rows", () => {
  const tot = storedWord("tot");
  const records = Array.from({ length: 41 }, (_, index) => searchRecord(tot, `cap-${index}`));
  const ranked = rankSearch(tot.coptic, records, () => {
    throw new Error("fuse must not run once 40 Coptic rows are collected");
  });

  assert.equal(ranked.length, 40);
  assert.deepEqual(
    ranked.map((row) => row.id),
    records.slice(0, 40).map((row) => row.id),
  );
});

type StoredWord = {
  id: string;
  coptic: string;
  kind: "lexicon" | "drill" | "name";
  translit: { ar: string };
  meaning: { ar: string } | null;
};

let cachedWords: StoredWord[] | undefined;

function storedWord(id: string): StoredWord & { meaning: { ar: string } } {
  cachedWords ??= (
    JSON.parse(readFileSync(join(process.cwd(), "src/data/json/words.json"), "utf8")) as {
      words: StoredWord[];
    }
  ).words;
  const word = cachedWords.find((row) => row.id === id);
  if (!word?.meaning) {
    throw new Error(`src/data/json/words.json has no meaning.ar for ${id}`);
  }
  return { ...word, meaning: word.meaning };
}

function searchRecord(word: StoredWord & { meaning: { ar: string } }, id: string): SearchRecord {
  return hydrateRecord({
    type: "word",
    id,
    coptic: word.coptic,
    mapped: null,
    ar: word.meaning.ar,
    label: word.meaning.ar,
    translitAr: word.translit.ar,
    wordKind: word.kind,
    group: null,
    href: `/vocabulary/${id}`,
  });
}
