import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { copticLetterCount, normalizeCoptic } from "../src/lib/coptic-text";
import { foldCopticLower } from "../src/lib/letters";

test("normalizeCoptic strips combining marks and keeps U+03E3", () => {
  const lower = alphaUnicode().lower;

  assert.equal(normalizeCoptic(`${lower}\u0300`), lower);
  assert.equal(normalizeCoptic(`${lower}\u0304`), lower);
  assert.equal(normalizeCoptic(`${lower}\u0307`), lower);
  assert.equal(normalizeCoptic("\u03E3"), "\u03E3");
});

test("copticLetterCount ignores U+0300", () => {
  const lower = alphaUnicode().lower;

  assert.equal(copticLetterCount(`${lower}\u0300`), copticLetterCount(lower));
  assert.equal(copticLetterCount(lower), [...lower].length);
});

test("foldCopticLower maps the upper letter and keeps U+0300", () => {
  const { lower, upper } = alphaUnicode();
  const marked = `${lower}\u0300`;

  assert.equal(foldCopticLower(upper), lower);
  assert.equal(foldCopticLower(marked), marked);
  assert.equal(foldCopticLower(marked).includes("\u0300"), true);
});

function alphaUnicode(): { lower: string; upper: string } {
  const file = JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/letters.json"), "utf8"),
  ) as { letters: { id: string; unicode: { lower: string; upper: string } }[] };
  const letter = file.letters.find((row) => row.id === "alpha");
  if (!letter) throw new Error("src/data/json/letters.json has no letter id alpha");
  return letter.unicode;
}
