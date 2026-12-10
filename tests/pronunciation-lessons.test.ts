import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  pronunciationLesson,
  type InlineWordRow,
  type PronunciationExampleView,
  type PronunciationLessonView,
} from "../src/features/lessons";
import { publishedWords } from "../src/lib/words";

type Arabic = { ar?: string; en?: string; fr?: string };

type StoredExample = {
  coptic: string;
  translit?: Arabic;
  translation?: Arabic;
  wordId?: string;
};

type PronunciationJson = {
  systems: { id: string; title: Arabic; body: Arabic }[];
  diphthongs: {
    id: string;
    cluster: string;
    result: Arabic;
    examples: StoredExample[];
  }[];
  pitfalls: { id: string; wrong: Arabic; right: Arabic }[];
  marks: { id: string; title: Arabic; body: Arabic; examples: StoredExample[] }[];
  drills: StoredExample[];
  spellList: { id: string; coptic: string }[];
};

type Fixture = {
  coptic: string;
  kind: "lexicon" | "drill" | "name";
  published: boolean;
  translit: { ar: string };
  audio: { src: string } | null;
};

const COPTIC_RUN = /[\u2C80-\u2CFF\u03E2-\u03EF\u0300-\u036F]+/gu;
const OURO = "ⲟⲩⲣⲟ";

function readPronunciation(): PronunciationJson {
  return JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/pronunciation.json"), "utf8"),
  ) as PronunciationJson;
}

function cloneFile(): PronunciationJson {
  return structuredClone(readPronunciation());
}

function fixture(over: Partial<Fixture> = {}): Fixture {
  return {
    coptic: OURO,
    kind: "lexicon",
    published: true,
    translit: { ar: "x" },
    audio: null,
    ...over,
  };
}

function matchedWords<W extends InlineWordRow>(
  lesson: PronunciationLessonView<W>,
): (W | null)[] {
  const out: (W | null)[] = [];
  for (const row of lesson.steps[1].diphthongs) {
    out.push(row.word);
    for (const example of row.examples) out.push(example.word);
  }
  for (const example of lesson.steps[2].examples) out.push(example.word);
  for (const drill of lesson.steps[4].drills) out.push(drill.word);
  return out;
}

function ouroExample<W extends InlineWordRow>(
  lesson: PronunciationLessonView<W>,
): PronunciationExampleView<W> {
  const found = lesson.steps[1].diphthongs.flatMap((row) =>
    row.examples.filter((example) => example.coptic === OURO),
  );
  assert.equal(found.length, 1);
  return found[0] as PronunciationExampleView<W>;
}

function collectRuns(value: unknown, into: Set<string>): void {
  if (typeof value === "string") {
    for (const run of value.match(COPTIC_RUN) ?? []) into.add(run);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectRuns(item, into);
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) collectRuns(child, into);
  }
}

function assertAbsentKey(value: unknown, key: string): void {
  if (Array.isArray(value)) {
    for (const item of value) assertAbsentKey(item, key);
    return;
  }
  if (value !== null && typeof value === "object") {
    assert.equal(Object.hasOwn(value, key), false);
    for (const child of Object.values(value)) assertAbsentKey(child, key);
  }
}

test("the five steps keep the chrome titles and the stored file", () => {
  // Break: a step moved, a chrome title replaced, or a stored field rewritten.
  const file = readPronunciation();
  const none: Fixture[] = [];
  const lesson = pronunciationLesson(none, file);

  assert.equal(lesson.title, "النطق واللفظ");
  assert.deepEqual(
    lesson.steps.map((step) => step.id),
    ["systems", "diphthongs", "jinkim", "pitfalls", "drills"],
  );
  assert.equal(lesson.steps[0].title, "النظامين");
  assert.equal(lesson.steps[1].title, "الحروف مع بعض");
  assert.equal(lesson.steps[2].title, "علامة الجينكم");
  assert.equal(lesson.steps[3].title, "غلط وصح");
  assert.equal(lesson.steps[4].title, "تمارين القراءة");

  assert.equal(file.systems.length, 2);
  assert.deepEqual(
    lesson.steps[0].systems.map((system) => system.id),
    ["church-modern", "old-bohairic"],
  );
  assert.deepEqual(lesson.steps[0].systems[0]?.title, file.systems[0]?.title);
  assert.deepEqual(lesson.steps[0].systems[0]?.body, file.systems[0]?.body);
  assert.deepEqual(lesson.steps[0].systems[1]?.title, file.systems[1]?.title);
  assert.deepEqual(lesson.steps[0].systems[1]?.body, file.systems[1]?.body);

  assert.equal(lesson.hero, "ⲟⲩ");
  assert.equal(lesson.hero, file.diphthongs[0]?.cluster);
  assert.equal(file.diphthongs.length, 7);
  assert.equal(lesson.steps[1].diphthongs.length, 7);
  for (let i = 0; i < file.diphthongs.length; i += 1) {
    const stored = file.diphthongs[i];
    const view = lesson.steps[1].diphthongs[i];
    assert.ok(stored);
    assert.ok(view);
    assert.equal(view.id, stored.id);
    assert.equal(view.cluster, stored.cluster);
    assert.deepEqual(view.result, stored.result);
    assert.equal(view.examples.length, stored.examples.length);
    for (let j = 0; j < stored.examples.length; j += 1) {
      const example = stored.examples[j];
      const seen = view.examples[j];
      assert.ok(example);
      assert.ok(seen);
      assert.equal(seen.coptic, example.coptic);
      assert.deepEqual(seen.translit, example.translit ?? null);
      assert.deepEqual(seen.translation, example.translation ?? null);
      assert.equal(Object.hasOwn(seen, "wordId"), false);
    }
  }

  assert.equal(file.marks.length, 1);
  assert.equal(file.marks[0]?.id, "jinkim");
  assert.equal(lesson.steps[2].title, file.marks[0]?.title.ar);
  assert.deepEqual(lesson.steps[2].body, file.marks[0]?.body);
  assert.equal(lesson.steps[2].examples.length, file.marks[0]?.examples.length);
  for (let i = 0; i < (file.marks[0]?.examples.length ?? 0); i += 1) {
    const example = file.marks[0]?.examples[i];
    const seen = lesson.steps[2].examples[i];
    assert.ok(example);
    assert.ok(seen);
    assert.equal(seen.coptic, example.coptic);
    assert.deepEqual(seen.translit, example.translit ?? null);
    assert.deepEqual(seen.translation, example.translation ?? null);
  }

  assert.equal(file.pitfalls.length, 4);
  assert.equal(lesson.steps[3].pitfalls.length, 4);
  for (let i = 0; i < file.pitfalls.length; i += 1) {
    const stored = file.pitfalls[i];
    const view = lesson.steps[3].pitfalls[i];
    assert.ok(stored);
    assert.ok(view);
    assert.equal(view.id, stored.id);
    assert.deepEqual(view.wrong, stored.wrong);
    assert.deepEqual(view.right, stored.right);
  }

  assert.equal(file.drills.length, 5);
  assert.equal(lesson.steps[4].drills.length, 5);
  for (let i = 0; i < file.drills.length; i += 1) {
    const stored = file.drills[i];
    const view = lesson.steps[4].drills[i];
    assert.ok(stored);
    assert.ok(view);
    assert.equal(view.coptic, stored.coptic);
    assert.deepEqual(view.translit, stored.translit ?? null);
    assert.deepEqual(view.translation, stored.translation ?? null);
  }

  assert.ok(matchedWords(lesson).length > 0);
  assert.ok(matchedWords(lesson).every((word) => word === null));
});

test("letterId is the first stored letter, including a capital and a jinkim mark", () => {
  // Break: lowercase-only lookup, or the combining mark swallowed into the glyph.
  const file = readPronunciation();
  const lesson = pronunciationLesson([] as Fixture[], file);

  assert.equal(lesson.steps[1].diphthongs[0]?.cluster, "ⲟⲩ");
  assert.equal(lesson.steps[1].diphthongs[0]?.letterId, "o");
  assert.equal(lesson.steps[1].diphthongs[0]?.examples[0]?.coptic, "ⲟⲩⲣⲟ");
  assert.equal(lesson.steps[1].diphthongs[0]?.examples[0]?.letterId, "o");
  assert.equal(lesson.steps[1].diphthongs[4]?.cluster, "ⲅⲅ");
  assert.equal(lesson.steps[1].diphthongs[4]?.letterId, "gamma");
  assert.equal(lesson.steps[2].examples[0]?.coptic, "ⲛ̀");
  assert.equal(lesson.steps[2].examples[0]?.letterId, "ni");
  assert.equal(lesson.steps[4].drills[0]?.coptic[0], "Ⲡ");
  assert.equal(lesson.steps[4].drills[0]?.letterId, "pi");

  const copy = cloneFile();
  const drill = copy.drills[0];
  assert.ok(drill);
  drill.coptic = "·";
  const changed = pronunciationLesson([] as Fixture[], copy);
  assert.equal(changed.steps[4].drills[0]?.coptic, "·");
  assert.equal(changed.steps[4].drills[0]?.letterId, null);
});

test("the hero is the first diphthong cluster", () => {
  // Break: the hero glyph is fixed instead of read from the file.
  const copy = cloneFile();
  const first = copy.diphthongs[0];
  assert.ok(first);
  first.cluster = "ⲁⲩ";
  const lesson = pronunciationLesson([] as Fixture[], copy);
  assert.equal(lesson.hero, "ⲁⲩ");
  assert.equal(lesson.steps[1].diphthongs[0]?.letterId, "alpha");
});

test("omitting translit and translation leaves both null and does not write the file", () => {
  // Break: a blank example is filled in, or the copy is written back to the JSON.
  const file = readPronunciation();
  const copy = cloneFile();
  const stored = copy.diphthongs[0]?.examples[0];
  assert.ok(stored);
  delete stored.translit;
  delete stored.translation;
  const lesson = pronunciationLesson([] as Fixture[], copy);
  const seen = lesson.steps[1].diphthongs[0]?.examples[0];
  assert.equal(seen?.translit, null);
  assert.equal(seen?.translation, null);
  const kept = lesson.steps[1].diphthongs[0]?.examples[1];
  assert.deepEqual(kept?.translit, file.diphthongs[0]?.examples[1]?.translit);
  assert.deepEqual(kept?.translation, file.diphthongs[0]?.examples[1]?.translation);

  const disk = readPronunciation();
  assert.deepEqual(
    disk.diphthongs[0]?.examples[0]?.translit,
    file.diphthongs[0]?.examples[0]?.translit,
  );
  assert.ok(disk.diphthongs[0]?.examples[0]?.translit);
});

test("a missing ar is null and an empty ar stays empty", () => {
  // Break: a missing reading is invented, or a stored blank is dropped.
  const copy = cloneFile();
  const marked = copy.marks[0]?.examples[0];
  const drill = copy.drills[1];
  assert.ok(marked);
  assert.ok(drill);
  marked.translit = {};
  delete marked.translation?.ar;
  drill.translit = { ar: "" };
  const lesson = pronunciationLesson([] as Fixture[], copy);
  assert.equal(lesson.steps[2].examples[0]?.translit, null);
  assert.equal(lesson.steps[2].examples[0]?.translation, null);
  assert.deepEqual(lesson.steps[4].drills[1]?.translit, { ar: "" });
});

test("inlineWord matches one teaching lexicon or name and refuses the other rows", () => {
  // Break: a drill, an unpublished row, audio, or two rows become the card, or wordId is the lookup.
  const file = readPronunciation();
  assert.equal(file.diphthongs[0]?.examples[0]?.coptic, OURO);
  assert.equal(file.diphthongs[0]?.examples[0]?.wordId, "ouro");

  const lexicon = fixture();
  const named = fixture({ kind: "name" });
  assert.equal(ouroExample(pronunciationLesson([lexicon], file)).word, lexicon);
  assert.equal(ouroExample(pronunciationLesson([named], file)).word, named);
  assert.equal(ouroExample(pronunciationLesson([fixture({ kind: "drill" })], file)).word, null);
  assert.equal(
    ouroExample(pronunciationLesson([fixture({ published: false })], file)).word,
    null,
  );
  assert.equal(
    ouroExample(pronunciationLesson([fixture({ audio: { src: "/audio/fixture.mp3" } })], file))
      .word,
    null,
  );
  assert.equal(
    ouroExample(pronunciationLesson([fixture(), fixture()], file)).word,
    null,
  );
  assert.equal(Object.hasOwn(ouroExample(pronunciationLesson([lexicon], file)), "wordId"), false);
});

test("the lesson has no spellList and no Coptic that the file keeps only there", () => {
  // Break: spellList is copied into a step, or a stem that exists only there is shown.
  const file = readPronunciation();
  const lesson = pronunciationLesson([] as Fixture[], file);
  assertAbsentKey(lesson, "spellList");
  assertAbsentKey(lesson, "wordId");

  const spellIds = new Set(file.spellList.map((row) => row.id));
  for (const step of lesson.steps) assert.equal(spellIds.has(step.id), false);
  assert.equal(spellIds.has("khimi"), true);
  assert.equal(spellIds.has("systems"), false);

  const allowed = new Set<string>();
  collectRuns(
    {
      systems: file.systems,
      diphthongs: file.diphthongs,
      marks: file.marks,
      pitfalls: file.pitfalls,
      drills: file.drills,
    },
    allowed,
  );
  const seen = new Set<string>();
  collectRuns(lesson, seen);
  for (const run of seen) assert.ok(allowed.has(run), run);

  const spellRuns = new Set<string>();
  collectRuns(file.spellList, spellRuns);
  for (const run of spellRuns) {
    if (!allowed.has(run)) assert.equal(seen.has(run), false, run);
  }
  assert.equal(seen.has("ⲭⲏⲙⲓ"), false);
  assert.equal(allowed.has("ⲭⲏⲙⲓ"), false);
});

test("an empty word list still returns the five steps", () => {
  // Break: the lesson is withheld until a dictionary row matches.
  const lesson = pronunciationLesson([] as Fixture[]);
  assert.deepEqual(
    lesson.steps.map((step) => step.id),
    ["systems", "diphthongs", "jinkim", "pitfalls", "drills"],
  );
  assert.equal(lesson.steps[1].diphthongs.length, 7);
  assert.equal(lesson.steps[3].pitfalls.length, 4);
  assert.equal(lesson.steps[4].drills.length, 5);
  assert.ok(matchedWords(lesson).every((word) => word === null));
});

test("the default file is the committed pronunciation.json", () => {
  // Break: getPronunciation() is not the file the lesson copies.
  const file = readPronunciation();
  const none: Fixture[] = [];
  assert.deepEqual(pronunciationLesson(none), pronunciationLesson(none, file));
});

test("a caller row stays that object when the real dictionary is passed", () => {
  // Break: the match is a clone, or a different row looked up by wordId.
  const words = publishedWords();
  const lesson = pronunciationLesson(words);
  for (const word of matchedWords(lesson)) {
    if (word !== null) assert.ok(words.includes(word));
  }
  assert.equal(lesson.steps.length, 5);
});

test("the wrong systems, a mark that is not jinkim, or an empty list throws", () => {
  // Break: a partial lesson is returned when the file shape is wrong.
  const swapped = cloneFile();
  swapped.systems.reverse();
  assert.throws(() => pronunciationLesson([] as Fixture[], swapped));

  const extra = cloneFile();
  extra.systems.push({ id: "third", title: { ar: "x" }, body: { ar: "y" } });
  assert.throws(() => pronunciationLesson([] as Fixture[], extra));

  const otherMark = cloneFile();
  const mark = otherMark.marks[0];
  assert.ok(mark);
  mark.id = "other";
  assert.throws(() => pronunciationLesson([] as Fixture[], otherMark));

  const noMark = cloneFile();
  noMark.marks = [];
  assert.throws(() => pronunciationLesson([] as Fixture[], noMark));

  const noDiphthongs = cloneFile();
  noDiphthongs.diphthongs = [];
  assert.throws(() => pronunciationLesson([] as Fixture[], noDiphthongs));

  const noPitfalls = cloneFile();
  noPitfalls.pitfalls = [];
  assert.throws(() => pronunciationLesson([] as Fixture[], noPitfalls));

  const noDrills = cloneFile();
  noDrills.drills = [];
  assert.throws(() => pronunciationLesson([] as Fixture[], noDrills));
});
