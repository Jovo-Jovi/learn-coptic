import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { shownThemeArt } from "../src/features/word-art";
import { exampleWordsForLetter, toWordCardModel } from "../src/lib/words";

/** The valid art literal from the fence. Assertions repeat the strings. */
const validArt = {
  src: "/images/words/ran.webp",
  width: 800,
  height: 800,
  style: "illustration",
  license: "commissioned",
  alt: { ar: "لوحة اسم مكتوب عليها بالقبطي" },
};

function teachingNoun(id: string, art: object) {
  return {
    id,
    kind: "lexicon" as const,
    partOfSpeech: "noun" as const,
    translit: { ar: "اسم" },
    art,
  };
}

test("the stored ro shown set is an empty theme with no ran key", () => {
  // Break: treating the stored ran image as a complete theme shows it on the letter page before its file exists and before the other teaching nouns are decided.
  const file = JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/words.json"), "utf8"),
  ) as { words: Array<{ id: string; art: unknown }> };
  const ran = file.words.find((word) => word.id === "ran");
  assert.ok(ran);
  assert.notEqual(ran.art, null);

  const art = shownThemeArt(exampleWordsForLetter("ro").shown);
  assert.deepEqual(art, {});
  assert.equal(Object.hasOwn(art, "ran"), false);
});

test("a teaching noun whose file check fails is an empty theme", () => {
  // Break: showing a noun image when the file check fails draws a broken image.
  const art = shownThemeArt([teachingNoun("shown-noun", validArt)], {
    fileExists: () => false,
  });
  assert.deepEqual(art, {});
});

test("the default file check rejects the stored path while the file is absent", () => {
  // Break: skipping the public-file check shows /images/words/ran.webp while that file is not on disk.
  const art = shownThemeArt([teachingNoun("shown-noun", validArt)]);
  assert.deepEqual(art, {});
});

test("one complete teaching noun returns its src and Arabic alt", () => {
  // Break: dropping alt.ar, rewriting src, or copying an English alt shows the wrong picture.
  const art = shownThemeArt([teachingNoun("shown-noun", validArt)], {
    fileExists: () => true,
  });
  assert.deepEqual(art, {
    "shown-noun": {
      src: "/images/words/ran.webp",
      altAr: "لوحة اسم مكتوب عليها بالقبطي",
    },
  });
});

test("ai-generated with no provenance is an empty theme even when the file check passes", () => {
  // Break: accepting a generated image with nothing recorded shows art the schema refuses.
  const art = shownThemeArt(
    [teachingNoun("shown-noun", { ...validArt, license: "ai-generated" })],
    { fileExists: () => true },
  );
  assert.deepEqual(art, {});
});

test("a remote src is an empty theme even when the file check passes", () => {
  // Break: accepting an https src loads an outside host.
  const art = shownThemeArt(
    [
      teachingNoun("shown-noun", {
        ...validArt,
        src: "https://example.com/a.webp",
      }),
    ],
    { fileExists: () => true },
  );
  assert.deepEqual(art, {});
});

test("width 400 is an empty theme even when the file check passes", () => {
  // Break: accepting width 400, or keeping a sibling when one image is the wrong size, shows a square the theme does not allow.
  const art = shownThemeArt(
    [
      teachingNoun("shown-noun", validArt),
      teachingNoun("shown-narrow", { ...validArt, width: 400 }),
    ],
    { fileExists: () => true },
  );
  assert.deepEqual(art, {});
});

test("height 400 is an empty theme even when the file check passes", () => {
  // Break: accepting height 400 shows an image that is not the 800×800 square.
  const art = shownThemeArt(
    [teachingNoun("shown-noun", { ...validArt, height: 400 })],
    { fileExists: () => true },
  );
  assert.deepEqual(art, {});
});

test("a src with a double slash or parent segment is an empty theme", () => {
  // Break: accepting // or .. reads a path outside the public file the theme allows.
  const doubled = shownThemeArt(
    [teachingNoun("shown-noun", { ...validArt, src: "//images/words/ran.webp" })],
    { fileExists: () => true },
  );
  assert.deepEqual(doubled, {});
  const parent = shownThemeArt(
    [teachingNoun("shown-noun", { ...validArt, src: "/images/../ran.webp" })],
    { fileExists: () => true },
  );
  assert.deepEqual(parent, {});
});

test("a lexicon row outside the teaching set does not empty a complete noun", () => {
  // Break: treating a harvest row with an empty translit as undecided hides a finished teaching theme.
  const art = shownThemeArt(
    [
      teachingNoun("shown-noun", validArt),
      { id: "harvest-row", kind: "lexicon" as const, translit: { ar: "" } },
    ],
    { fileExists: () => true },
  );
  assert.deepEqual(art, {
    "shown-noun": {
      src: "/images/words/ran.webp",
      altAr: "لوحة اسم مكتوب عليها بالقبطي",
    },
  });
});

test("toWordCardModel leaves artwork unset", () => {
  // Break: copying art onto every card shows an image on vocabulary, practice, and lessons.
  const { shown } = exampleWordsForLetter("ro");
  assert.ok(shown.length > 0);
  for (const word of shown) {
    assert.equal(Object.hasOwn(toWordCardModel(word), "artwork"), false);
  }
});

test("an undecided lexicon row beside a complete noun is an empty theme", () => {
  // Break: illustrating a letter page while a teaching lexicon row still has no part of speech ships a half-finished theme.
  const art = shownThemeArt(
    [
      teachingNoun("shown-noun", validArt),
      {
        id: "shown-open",
        kind: "lexicon" as const,
        translit: { ar: "كلمة" },
      },
    ],
    { fileExists: () => true },
  );
  assert.deepEqual(art, {});
});

test("a drill with art is not a key and does not empty a complete noun", () => {
  // Break: treating a drill as a theme noun either shows a drill picture or hides a finished noun theme.
  const art = shownThemeArt(
    [
      teachingNoun("shown-noun", validArt),
      {
        id: "shown-drill",
        kind: "drill" as const,
        translit: { ar: "تمرين" },
        art: validArt,
      },
      {
        id: "shown-verb",
        kind: "lexicon" as const,
        partOfSpeech: "verb" as const,
        translit: { ar: "فعل" },
        art: validArt,
      },
    ],
    { fileExists: () => true },
  );
  assert.deepEqual(art, {
    "shown-noun": {
      src: "/images/words/ran.webp",
      altAr: "لوحة اسم مكتوب عليها بالقبطي",
    },
  });
  assert.equal(Object.hasOwn(art, "shown-drill"), false);
  assert.equal(Object.hasOwn(art, "shown-verb"), false);
});
