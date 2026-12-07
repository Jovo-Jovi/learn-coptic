import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  glossPieces,
  highlightFromGloss,
  splitHighlight,
  standaloneCount,
  standaloneIndex,
} from "../src/lib/arabic-highlight";
import {
  lineHighlightForToken,
  prayerGlossMaps,
  uniqueTeachingGlossByCoptic,
} from "../src/lib/prayer-line-highlight";
import { foldCopticLower } from "../src/lib/letters";
import { PARSE_FIXTURES } from "../src/lib/coptic-parse";

type PrayerToken = {
  coptic: string;
  wordId?: string | null;
  gloss?: string;
  arHighlight?: string;
};

type PrayerLine = {
  id: string;
  translation: { ar: string };
  tokens: PrayerToken[];
};

type PrayersFile = {
  prayers: { id: string; lines: PrayerLine[] }[];
};

test("glossPieces splits a stored gloss and keeps a one-character highlight", () => {
  const slashGloss = glossContainingSlash(prayerLine("khen-efran", "l1").tokens);
  assert.deepEqual(
    glossPieces(slashGloss),
    slashGloss.split("/").map((part) => part.trim()),
  );

  const oneCharacter = prayerLine("khen-efran", "l2").tokens[0]?.arHighlight;
  if (!oneCharacter) throw new Error("khen-efran l2 tokens[0] has no arHighlight");
  assert.equal([...oneCharacter].length, 1);
  assert.deepEqual(glossPieces(oneCharacter), [oneCharacter]);

  const possessive = storedHighlight(
    tokenMatching(prayerLine("lords-prayer", "l2").tokens, ["poss-pen"]),
  );
  const firstCodePoint = [...possessive][0];
  if (firstCodePoint === undefined) throw new Error("poss-pen arHighlight is empty");
  assert.deepEqual(glossPieces(firstCodePoint), []);
});

test("standaloneIndex matches one stored highlight and rejects an inner prefix", () => {
  const storedLine = prayerLine("lords-prayer", "l2");
  const highlight = storedHighlight(tokenMatching(storedLine.tokens, ["art-ni"]));
  const lineAr = storedLine.translation.ar;
  const inner = highlight.slice(0, -1);
  if (inner.length === 0) throw new Error("art-ni arHighlight has no code unit to drop");

  assert.ok(standaloneIndex(lineAr, highlight) >= 0);
  assert.equal(standaloneCount(lineAr, highlight), 1);
  assert.equal(standaloneIndex(lineAr, inner), -1);
});

test("highlightFromGloss returns the unique relative phrase", () => {
  const storedLine = prayerLine("lords-prayer", "l2");
  const highlight = storedHighlight(
    tokenMatching(storedLine.tokens, ["rel-et", "prep-khen"]),
  );
  const lineAr = storedLine.translation.ar;
  const short = highlight.slice(highlight.lastIndexOf(" ") + 1);

  assert.equal(highlight.includes(" "), true);
  assert.equal(highlightFromGloss(lineAr, short), short);
  assert.equal(highlightFromGloss(lineAr, short, { relative: true }), highlight);
});

test("splitHighlight rebuilds the stored line", () => {
  const storedLine = prayerLine("lords-prayer", "l2");
  const highlight = storedHighlight(tokenMatching(storedLine.tokens, ["poss-pen"]));
  const parts = splitHighlight(storedLine.translation.ar, highlight);
  if (!parts) throw new Error("splitHighlight returned null for a stored arHighlight");

  assert.equal(parts.before + parts.match + parts.after, storedLine.translation.ar);
  assert.equal(parts.match, highlight);
});

test("lineHighlightForToken returns a stored arHighlight the line contains", () => {
  const ctx = highlightContext();
  let checked = 0;

  for (const prayer of readPrayers().prayers) {
    for (const storedLine of prayer.lines) {
      for (const token of storedLine.tokens) {
        const highlight = token.arHighlight;
        if (!highlight || !storedLine.translation.ar.includes(highlight)) continue;
        checked += 1;
        assert.equal(lineHighlightForToken(token, storedLine.translation.ar, ctx), highlight);
      }
    }
  }

  assert.ok(checked > 0);
});

test("a highlight stays inside the line and a blank or repeated gloss does not", () => {
  const file = readPrayers();
  const ctx = highlightContext();
  let checked = 0;

  for (const prayer of file.prayers) {
    for (const storedLine of prayer.lines) {
      for (const token of storedLine.tokens) {
        checked += 1;
        const result = lineHighlightForToken(token, storedLine.translation.ar, ctx);
        assert.ok(result === null || storedLine.translation.ar.includes(result));
      }
    }
  }
  assert.ok(checked > 0);

  const storedLine = lineIn(file, "lords-prayer", "l2");
  const highlight = storedHighlight(tokenMatching(storedLine.tokens, ["poss-pen"]));
  const repeated = `${storedLine.translation.ar} ${storedLine.translation.ar}`;

  assert.equal(highlightFromGloss(storedLine.translation.ar, ""), null);
  assert.equal(highlightFromGloss(repeated, highlight), null);
});

function highlightContext() {
  return {
    teachingGloss: uniqueTeachingGlossByCoptic(),
    maps: prayerGlossMaps(),
  };
}

function readPrayers(): PrayersFile {
  return JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/prayers.json"), "utf8"),
  ) as PrayersFile;
}

function lineIn(file: PrayersFile, prayerId: string, lineId: string): PrayerLine {
  const prayer = file.prayers.find((row) => row.id === prayerId);
  if (!prayer) throw new Error(`prayers.json has no prayer ${prayerId}`);
  const storedLine = prayer.lines.find((row) => row.id === lineId);
  if (!storedLine) throw new Error(`prayers.json ${prayerId} has no line ${lineId}`);
  return storedLine;
}

function prayerLine(prayerId: string, lineId: string): PrayerLine {
  return lineIn(readPrayers(), prayerId, lineId);
}

function fixtureCoptic(ids: readonly string[]): string {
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
  return row.coptic;
}

function tokenMatching(tokens: PrayerToken[], ids: readonly string[]): PrayerToken {
  const coptic = fixtureCoptic(ids);
  const hits = tokens.filter(
    (token) => foldCopticLower(token.coptic) === foldCopticLower(coptic),
  );
  if (hits.length !== 1) {
    throw new Error(`expected 1 prayer token for ${ids.join(",")}, found ${hits.length}`);
  }
  const token = hits[0];
  if (!token) throw new Error(`expected 1 prayer token for ${ids.join(",")}, found 0`);
  return token;
}

function storedHighlight(token: PrayerToken): string {
  if (!token.arHighlight) throw new Error("prayer token has no arHighlight");
  return token.arHighlight;
}

function glossContainingSlash(tokens: PrayerToken[]): string {
  const hits = tokens.filter((token) => token.gloss?.includes("/"));
  if (hits.length !== 1) {
    throw new Error(`expected 1 gloss containing /, found ${hits.length}`);
  }
  const gloss = hits[0]?.gloss;
  if (!gloss) throw new Error("gloss containing / is missing");
  return gloss;
}
