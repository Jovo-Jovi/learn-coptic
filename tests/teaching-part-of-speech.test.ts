import assert from "node:assert/strict";
import test from "node:test";
// docs/fences/T08.md requires this .mts specifier. tsconfig does not set
// allowImportingTsExtensions, so tsc reports TS5097 on the line below.
// @ts-expect-error TS5097
import { decidePartOfSpeech, mapPos, writePartOfSpeech } from "../scripts/tag-teaching-pos.mts";

test("a single part_of_speech اسم classifies as noun", () => {
  // Break: dropping the اسم branch, or mapping it to any other tag, tags a noun as something else.
  assert.equal(mapPos([{ part_of_speech: "اسم" }]), "noun");
});

test("فعل and اسم on one headword return null", () => {
  // Break: picking either sense, or collapsing mixed senses to a tag, invents a part of speech.
  assert.equal(mapPos([{ part_of_speech: "فعل" }, { part_of_speech: "اسم" }]), null);
});

test("a fixture with no headword is undecided", () => {
  // Break: tagging from senses or from the Arabic gloss when no headword matches.
  const decision = decidePartOfSpeech(
    [
      {
        id: "no-head",
        kind: "lexicon",
        normalized: "ⲁ",
        translit: { ar: "ا" },
      },
    ],
    [{ senses: [{ part_of_speech: "اسم" }] }],
  );
  assert.deepEqual(decision.already, []);
  assert.deepEqual(decision.unique, []);
  assert.deepEqual(decision.undecided, ["no-head"]);
});

test("a stored partOfSpeech is kept when mapPos would say something else", () => {
  // Break: replacing a stored tag with the dictionary tag overwrites efran or efiot.
  const senses = [{ part_of_speech: "فعل" }];
  assert.equal(mapPos(senses), "verb");
  const decision = decidePartOfSpeech(
    [
      {
        id: "kept-noun",
        kind: "lexicon",
        normalized: "ⲁ",
        translit: { ar: "ا" },
        partOfSpeech: "noun",
      },
    ],
    [{ headword: "ⲁ", senses }],
  );
  assert.deepEqual(decision.already, ["kept-noun"]);
  assert.deepEqual(decision.unique, []);
  assert.deepEqual(decision.undecided, []);
});

test('an undecided row is left unchanged and the agreed row gains "partOfSpeech": "noun" on its own line immediately before "art"', () => {
  // Break: an undecided row is left unchanged and the agreed row gains "partOfSpeech": "noun" on its own line immediately before "art".
  const original = `{
  "words": [
    {
      "id": "ready-noun",
      "art": null
    },
    {
      "id": "still-open",
      "art": null
    }
  ]
}
`;
  const decision = {
    already: [],
    unique: [{ id: "ready-noun", partOfSpeech: "noun" as const }],
    undecided: ["still-open"],
  };
  const expected = `{
  "words": [
    {
      "id": "ready-noun",
      "partOfSpeech": "noun",
      "art": null
    },
    {
      "id": "still-open",
      "art": null
    }
  ]
}
`;
  assert.equal(writePartOfSpeech(original, decision), expected);
});

test("one agreed noun is inserted before art and a gloss or variant is not the tag", () => {
  // Break: re-serializing the file, tagging a drill or a name, or reading variants or the gloss.
  const original = `{
  "words": [
    {
      "id": "only-noun",
      "normalized": "ⲁ",
      "kind": "lexicon",
      "translit": { "ar": "ا" },
      "meaning": { "ar": "فعل" },
      "art": null
    },
    {
      "id": "read-drill",
      "normalized": "ⲁ",
      "kind": "drill",
      "translit": { "ar": "تدريب" },
      "art": null
    },
    {
      "id": "proper-name",
      "normalized": "ⲁ",
      "kind": "name",
      "translit": { "ar": "اسم" },
      "art": null
    }
  ]
}
`;
  const words = (
    JSON.parse(original) as {
      words: {
        id: string;
        kind: string;
        normalized: string;
        translit: { ar: string };
        meaning?: { ar: string };
      }[];
    }
  ).words;
  const decision = decidePartOfSpeech(words, [
    {
      headword: "ⲁ",
      variants: [{ part_of_speech: "فعل" }],
      senses: [{ part_of_speech: "اسم" }],
    },
  ]);
  assert.deepEqual(decision.already, []);
  assert.deepEqual(decision.undecided, []);
  assert.deepEqual(decision.unique, [{ id: "only-noun", partOfSpeech: "noun" }]);
  const expected = `{
  "words": [
    {
      "id": "only-noun",
      "normalized": "ⲁ",
      "kind": "lexicon",
      "translit": { "ar": "ا" },
      "meaning": { "ar": "فعل" },
      "partOfSpeech": "noun",
      "art": null
    },
    {
      "id": "read-drill",
      "normalized": "ⲁ",
      "kind": "drill",
      "translit": { "ar": "تدريب" },
      "art": null
    },
    {
      "id": "proper-name",
      "normalized": "ⲁ",
      "kind": "name",
      "translit": { "ar": "اسم" },
      "art": null
    }
  ]
}
`;
  assert.equal(writePartOfSpeech(original, decision), expected);
});
