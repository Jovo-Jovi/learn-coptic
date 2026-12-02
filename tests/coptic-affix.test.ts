import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  grammarStems,
  POSSESSIVE_PREFIXES,
  RELATIVE_PREFIXES,
  stripPossessive,
  stripRelative,
} from "../src/lib/coptic-affix";
import { stripOneArticle } from "../src/lib/coptic-text";
import { foldCopticLower } from "../src/lib/letters";
import { PARSE_FIXTURES } from "../src/lib/coptic-parse";

test("stripRelative peels the relative fixture and keeps a prefix-free fixture", () => {
  const relative = fixtureByAffixIds(["rel-et", "prep-khen"]);
  const folded = foldCopticLower(relative.coptic);

  assert.equal(stripRelative(folded), folded.slice(longestRelativePrefix(folded).length));

  const bare = fixtureByCoptic(affixForm("prep-nem"));
  assert.equal(stripRelative(foldCopticLower(bare.coptic)), null);
  assert.equal(stripRelative(foldCopticLower(affixForm("rel-et"))), null);
});

test("stripPossessive peels the possessive fixture to its stored stem", () => {
  const possessive = fixtureByAffixIds(["poss-pek"]);
  const folded = foldCopticLower(possessive.coptic);
  const peeled = POSSESSIVE_PREFIXES.find(
    (prefix) => folded.startsWith(prefix) && folded.slice(prefix.length) === possessive.stem,
  );

  assert.ok(peeled);
  assert.equal(stripPossessive(folded), possessive.stem);

  const bare = fixtureByCoptic(affixForm("prep-nem"));
  assert.equal(stripPossessive(foldCopticLower(bare.coptic)), null);
});

test("stripOneArticle peels the article fixtures and returns null for the article alone", () => {
  const plural = fixtureByAffixIds(["art-ni"]);
  const jinkim = fixtureByAffixIds(["jinkim-p"]);

  assert.equal(stripOneArticle(plural.coptic), plural.stem);
  assert.equal(stripOneArticle(jinkim.coptic), jinkim.stem);
  assert.equal(stripOneArticle(affixForm("art-ni")), null);
  assert.equal(stripOneArticle(affixForm("art-pi")), null);
});

test("grammarStems includes the possessive surface and its stored stem", () => {
  const possessive = fixtureByAffixIds(["poss-pek"]);
  const folded = foldCopticLower(possessive.coptic);
  const stems = grammarStems(possessive.coptic);

  assert.ok(stems.some((entry) => entry.stem === folded && entry.relative === false));
  assert.ok(stems.some((entry) => entry.stem === possessive.stem && entry.relative === false));
  assert.deepEqual(
    stems.filter((entry) => entry.relative),
    [],
  );
});

test("grammarStems marks only the relative remainder", () => {
  const relative = fixtureByAffixIds(["rel-et", "prep-khen"]);
  const folded = foldCopticLower(relative.coptic);
  const remainder = folded.slice(longestRelativePrefix(folded).length);
  const stems = grammarStems(relative.coptic);
  const marked = stems.filter((entry) => entry.relative);
  const only = marked[0];

  assert.equal(marked.length, 1);
  if (!only) throw new Error("relative fixture produced no relative stem");
  assert.equal(only.stem, remainder);
  assert.ok(stems.some((entry) => entry.stem === folded && entry.relative === false));
});

test("grammarStems on a stem fixture adds only that surface", () => {
  const bare = fixtureByCoptic(affixForm("prep-nem"));
  const folded = foldCopticLower(bare.coptic);

  assert.deepEqual(grammarStems(bare.coptic), [{ stem: folded, relative: false }]);
});

function fixtureByAffixIds(ids: readonly string[]) {
  const hits = PARSE_FIXTURES.filter(
    (row) =>
      row.affixIds.length === ids.length &&
      row.affixIds.every((id, index) => id === ids[index]),
  );
  if (hits.length !== 1) {
    throw new Error(`PARSE_FIXTURES affixIds ${ids.join(",")}: expected 1, found ${hits.length}`);
  }
  const row = hits[0];
  if (!row) throw new Error(`PARSE_FIXTURES affixIds ${ids.join(",")}: missing`);
  return row;
}

function fixtureByCoptic(coptic: string) {
  const hits = PARSE_FIXTURES.filter((row) => row.coptic === coptic);
  if (hits.length !== 1) {
    throw new Error(`PARSE_FIXTURES coptic form: expected 1, found ${hits.length}`);
  }
  const row = hits[0];
  if (!row) throw new Error("PARSE_FIXTURES coptic form: missing");
  return row;
}

function affixForm(id: string): string {
  const file = JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/grammar-rules.json"), "utf8"),
  ) as { affixes?: { id: string; form?: string }[] };
  if (!Array.isArray(file.affixes)) throw new Error("grammar-rules.json has no affixes array");
  const row = file.affixes.find((affix) => affix.id === id);
  if (!row?.form) throw new Error(`grammar-rules.json has no form for affix id ${id}`);
  return row.form;
}

function longestRelativePrefix(folded: string): string {
  let prefix = "";
  for (const entry of RELATIVE_PREFIXES) {
    if (folded.startsWith(entry) && entry.length > prefix.length) prefix = entry;
  }
  if (!prefix) throw new Error("folded fixture starts with no RELATIVE_PREFIXES entry");
  return prefix;
}
