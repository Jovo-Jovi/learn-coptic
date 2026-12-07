import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LetterChip } from "../src/components/LetterChip";
import {
  advanceStep,
  curriculumLessons,
  grammarLevel,
  grammarPointsInOrder,
  inlineWord,
  lessonReachable,
  retreatStep,
  sectionState,
} from "../src/features/lessons";

type FixtureWord = {
  id: string;
  coptic: string;
  kind: "lexicon" | "drill" | "name";
  published: boolean;
  translit: { ar: string };
  audio: { src: string } | null;
};

test("the committed grammar file has ten points and the first is sentence-nouns-articles", () => {
  const points = grammarPointsInOrder();

  assert.equal(points.length, 10);
  assert.equal(points[0]?.id, "sentence-nouns-articles");
  assert.equal(points[0]?.order, 1);
  assert.equal(grammarLevel().id, "level-2-grammar-basics");
});

test("a draft lesson is not reachable and a published lesson with a published prerequisite is", () => {
  const lessons = curriculumLessons();
  const articles = lessons.find((lesson) => lesson.id === "articles");
  const prayer = lessons.find((lesson) => lesson.id === "l1-first-prayer");

  assert.ok(articles);
  assert.ok(prayer);
  assert.equal(lessonReachable(articles, lessons), false);
  assert.equal(lessonReachable(prayer, lessons), true);
});

test("a missing or unpublished prerequisite keeps a published lesson unreachable", () => {
  const published = { id: "ready", status: "published" as const, requires: [] as string[] };
  const draft = { id: "held", status: "draft" as const, requires: [] as string[] };
  const lessons = [published, draft];

  assert.equal(lessonReachable(draft, lessons), false);
  assert.equal(
    lessonReachable({ id: "gap", status: "published", requires: ["missing"] }, lessons),
    false,
  );
  assert.equal(
    lessonReachable({ id: "waits", status: "published", requires: ["held"] }, lessons),
    false,
  );
  assert.equal(
    lessonReachable({ id: "opens", status: "published", requires: ["ready"] }, lessons),
    true,
  );
  assert.equal(
    lessonReachable(
      { id: "half", status: "published", requires: ["ready", "missing"] },
      lessons,
    ),
    false,
  );
});

test("advance and retreat move one section and a later section stays locked", () => {
  const count = 4;

  assert.equal(advanceStep(0, count), 1);
  assert.equal(advanceStep(1, count), 2);
  assert.equal(advanceStep(3, count), 3);
  assert.equal(retreatStep(2, count), 1);
  assert.equal(retreatStep(0, count), 0);
  assert.equal(sectionState(0, 0), "current");
  assert.equal(sectionState(1, 0), "locked");
  assert.equal(sectionState(2, 0), "locked");

  const opened = advanceStep(0, count);
  assert.equal(opened, 1);
  assert.notEqual(opened, 2);
  assert.equal(sectionState(0, opened), "done");
  assert.equal(sectionState(1, opened), "current");
  assert.equal(sectionState(2, opened), "locked");

  const point = grammarPointsInOrder()[0];
  assert.equal(point?.id, "sentence-nouns-articles");
  const stored = point?.sections.length ?? 0;
  assert.ok(stored >= 3);
  assert.equal(advanceStep(0, stored), 1);
  assert.equal(sectionState(2, advanceStep(0, stored)), "locked");
  assert.equal(retreatStep(advanceStep(0, stored), stored), 0);
});

test("inlineWord returns the one published teaching-set lexicon or name with no audio", () => {
  const { lower, upper } = alphaUnicode();
  const marked = `${lower}\u0300`;

  assert.equal(inlineWord(lower, [word({ id: "lex" })])?.id, "lex");
  assert.equal(inlineWord(lower, [word({ id: "nm", kind: "name" })])?.id, "nm");
  assert.equal(inlineWord(marked, [word({ id: "folded", coptic: upper })])?.id, "folded");
  assert.equal(inlineWord(lower, [word({ id: "silent", audio: { src: "" } })])?.id, "silent");
  assert.equal(
    inlineWord(lower, [
      word({ id: "heard", audio: { src: "/audio/fixture.mp3" } }),
      word({ id: "quiet", kind: "name" }),
    ])?.id,
    "quiet",
  );
  assert.equal(
    inlineWord(lower, [word({ id: "drill", kind: "drill" }), word({ id: "kept" })])?.id,
    "kept",
  );
  assert.equal(
    inlineWord(lower, [word({ id: "hidden", published: false }), word({ id: "shown" })])?.id,
    "shown",
  );
});

test("inlineWord refuses a drill, a harvest-only row, an unpublished row, audio, none, and many", () => {
  const { lower, upper } = alphaUnicode();

  assert.equal(inlineWord(lower, [word({ kind: "drill" })]), null);
  assert.equal(inlineWord(lower, [word({ translit: { ar: "" } })]), null);
  assert.equal(inlineWord(lower, [word({ kind: "name", translit: { ar: "" } })]), null);
  assert.equal(inlineWord(lower, [word({ published: false })]), null);
  assert.equal(inlineWord(lower, [word({ audio: { src: "/audio/fixture.mp3" } })]), null);
  assert.equal(inlineWord(lower, [word({ coptic: `${upper}${lower}` })]), null);
  assert.equal(inlineWord(lower, []), null);
  assert.equal(inlineWord(lower, [word({ id: "a" }), word({ id: "b" })]), null);
  assert.equal(
    inlineWord(lower, [word({ id: "lower" }), word({ id: "upper", coptic: upper })]),
    null,
  );
});

test("LetterChip links a stored letter and renders nothing for an unknown id", () => {
  const alpha = alphaLetter();
  const html = renderToStaticMarkup(createElement(LetterChip, { id: alpha.id }));
  // Break: an aria-label of only name.ar replaces the painted lowercase glyph
  // (axe label-content-name-mismatch). name.ar must stay in that same name.
  const name = linkAccessibleName(html);

  assert.ok(html.includes(`href="/letter/${alpha.id}"`));
  assert.ok(html.includes(`data-group="${alpha.group}"`));
  assert.ok(name.includes(alpha.unicode.lower), "accessible name omits the lowercase glyph");
  assert.ok(name.includes(alpha.name.ar), "accessible name omits name.ar");
  assert.ok(html.includes(alpha.unicode.lower));
  assert.equal(html.includes(alpha.unicode.upper), false);
  assert.ok(html.includes("min-h-11"));
  assert.ok(html.includes("min-w-11"));
  assert.equal(renderToStaticMarkup(createElement(LetterChip, { id: "no-such-letter" })), "");
});

/** An aria-label replaces the link contents. Text inside aria-hidden is not part of the name. */
function linkAccessibleName(html: string): string {
  const open = html.match(/<a\b([^>]*)>/);
  if (!open) return "";
  const labelled = (open[1] ?? "").match(/\baria-label="([^"]*)"/);
  if (labelled?.[1] !== undefined) return decodeHtml(labelled[1]);

  const start = html.indexOf(open[0]) + open[0].length;
  const end = html.lastIndexOf("</a>");
  const inner = end > start ? html.slice(start, end) : "";
  return decodeHtml(textOutsideHidden(inner)).replace(/\s+/g, " ").trim();
}

function textOutsideHidden(html: string): string {
  let out = "";
  let i = 0;
  while (i < html.length) {
    if (html.startsWith("<", i)) {
      const close = html.indexOf(">", i);
      if (close === -1) break;
      const tag = html.slice(i, close + 1);
      const name = /^<([a-zA-Z0-9]+)/.exec(tag)?.[1];
      const hidden = name !== undefined && /\baria-hidden="true"/.test(tag);
      if (hidden && name) {
        const endTag = `</${name}>`;
        const end = html.indexOf(endTag, close + 1);
        i = end === -1 ? html.length : end + endTag.length;
        continue;
      }
      i = close + 1;
      continue;
    }
    const next = html.indexOf("<", i);
    out += html.slice(i, next === -1 ? html.length : next);
    i = next === -1 ? html.length : next;
  }
  return out;
}

function decodeHtml(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function word(over: Partial<FixtureWord> = {}): FixtureWord {
  const { lower } = alphaUnicode();
  return {
    id: "row",
    coptic: lower,
    kind: "lexicon",
    published: true,
    translit: { ar: "x" },
    audio: null,
    ...over,
  };
}

function alphaLetter(): {
  id: string;
  group: number;
  name: { ar: string };
  unicode: { lower: string; upper: string };
} {
  const file = JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/letters.json"), "utf8"),
  ) as {
    letters: {
      id: string;
      group: number;
      name: { ar: string };
      unicode: { lower: string; upper: string };
    }[];
  };
  const letter = file.letters.find((row) => row.id === "alpha");
  if (!letter) throw new Error("src/data/json/letters.json has no letter id alpha");
  return letter;
}

function alphaUnicode(): { lower: string; upper: string } {
  return alphaLetter().unicode;
}
