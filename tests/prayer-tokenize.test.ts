import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { tokenizeCopticLine } from "../src/lib/resolve-word";

type PrayerToken = { coptic: string };

type PrayerLine = {
  id: string;
  coptic: string;
  tokens: PrayerToken[];
};

test("tokenizeCopticLine splits a stored prayer line into its stored tokens", () => {
  const storedLine = prayerLine("lords-prayer", "l2");
  const stored = storedLine.tokens.map((token) => token.coptic);

  assert.deepEqual(tokenizeCopticLine(storedLine.coptic), stored);
});

test("tokenizeCopticLine drops separators and empty parts", () => {
  const stored = prayerLine("lords-prayer", "l2").tokens.map((token) => token.coptic);
  const left = stored[0];
  const right = stored[1];
  if (!left || !right) throw new Error("lords-prayer l2 has fewer than two tokens");

  assert.deepEqual(tokenizeCopticLine(`${left},${right}`), [left, right]);
  assert.deepEqual(tokenizeCopticLine(`${left}\u00B7${right}`), [left, right]);
  assert.deepEqual(tokenizeCopticLine(`(${left})(${right})`), [left, right]);
  assert.deepEqual(tokenizeCopticLine(""), []);
  assert.deepEqual(tokenizeCopticLine("   "), []);
});

test("tokenizeCopticLine keeps combining marks inside one token", () => {
  const storedLine = prayerLine("khen-efran", "l1");
  const stored = storedLine.tokens.map((token) => token.coptic);
  const result = tokenizeCopticLine(storedLine.coptic);
  const marked = stored.filter((coptic) => coptic.includes("\u0300"));
  const markedCoptic = marked[0];

  assert.deepEqual(result, stored);
  assert.equal(marked.length, 1);
  if (!markedCoptic) throw new Error("khen-efran l1 has no token that includes U+0300");
  assert.equal(markedCoptic.includes("\u0300"), true);
  assert.ok([...markedCoptic].some((ch) => ch !== "\u0300"));
  assert.equal(result.filter((part) => part === markedCoptic).length, 1);
  assert.equal(result.includes("\u0300"), false);
});

function prayerLine(prayerId: string, lineId: string): PrayerLine {
  const file = JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/prayers.json"), "utf8"),
  ) as { prayers: { id: string; lines: PrayerLine[] }[] };
  const prayer = file.prayers.find((row) => row.id === prayerId);
  if (!prayer) throw new Error(`prayers.json has no prayer ${prayerId}`);
  const storedLine = prayer.lines.find((row) => row.id === lineId);
  if (!storedLine) throw new Error(`prayers.json ${prayerId} has no line ${lineId}`);
  return storedLine;
}
