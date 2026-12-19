import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LetterHero } from "../src/components/LetterHero";
import { WordCard } from "../src/components/WordCard";
import { getLetterById } from "../src/lib/letters";
import { publishedDrills, toWordCardModel } from "../src/lib/words";

/**
 * Break: aria-label "نسخ الحرف" replaces the visible labels كبير and صغير
 * (axe label-content-name-mismatch on /letter/alpha).
 */
test("the letter copy control keeps كبير and صغير in its accessible name", () => {
  const letter = getLetterById("alpha");
  assert.ok(letter, "committed alpha letter");
  const html = renderToStaticMarkup(createElement(LetterHero, { letter }));
  const button = buttonContaining(html, "كبير");

  assert.ok(button, "copy control");
  assert.equal(html.includes(">كبير<"), true);
  assert.equal(html.includes(">صغير<"), true);
  assert.equal(button.name.includes("كبير"), true);
  assert.equal(button.name.includes("صغير"), true);
  assert.equal(button.name.includes(letter.unicode.upper), true);
  assert.equal(button.name.includes(letter.unicode.lower), true);
  assert.equal(button.name.includes(letter.athanasiusKey?.upper ?? "A"), false);
  assert.equal(button.name.includes(letter.athanasiusKey?.lower ?? "a"), false);
});

/**
 * Break: a drill reading in text-text-dim (#6b6b78) on the drill surface
 * (#ececf2) is contrast 4.46 (axe color-contrast on /practice).
 */
test("a drill reading uses the text token on the drill surface", () => {
  const drill = publishedDrills().find((word) => word.translit.ar.trim().length > 0);
  assert.ok(drill, "committed drill with a stored transliteration");
  const model = toWordCardModel(drill);
  const html = renderToStaticMarkup(createElement(WordCard, { word: model }));
  const span = spanClass(html, model.translitAr);

  assert.ok(span, "reading span");
  assert.equal(span.split(/\s+/).includes("text-text"), true);
  assert.equal(span.split(/\s+/).includes("text-text-dim"), false);
});

function buttonContaining(
  html: string,
  visible: string,
): { name: string } | null {
  const re = /<button\b([^>]*)>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const start = match.index + match[0].length;
    const end = html.indexOf("</button>", start);
    if (end === -1) continue;
    const inner = html.slice(start, end);
    if (!inner.includes(visible)) continue;
    const labelled = /\baria-label="([^"]*)"/.exec(match[1] ?? "");
    const name = labelled?.[1] !== undefined
      ? decodeHtml(labelled[1])
      : decodeHtml(textOutsideHidden(inner)).replace(/\s+/g, " ").trim();
    return { name };
  }
  return null;
}

function spanClass(html: string, text: string): string | null {
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`<span class="([^"]*)">${escaped}</span>`).exec(html);
  return match?.[1] ?? null;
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
      if (tag.startsWith("</")) {
        i = close + 1;
        continue;
      }
      i = close + 1;
      continue;
    }
    const next = html.indexOf("<", i);
    const chunk = html.slice(i, next === -1 ? html.length : next);
    out += chunk;
    i = next === -1 ? html.length : next;
  }
  return out;
}

function decodeHtml(value: string): string {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}
