import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { Artwork } from "../src/data/schema/index";

/** Fields the stored `ran` image already has, copied as literals. */
const ranFields = {
  src: "/images/words/ran.webp",
  width: 800,
  height: 800,
  alt: {
    ar: "لوحة اسم مكتوب عليها بالقبطي",
    en: "A name plate written in Coptic",
  },
  style: "illustration",
} as const;

test("the stored ran image parses as commissioned with no provenance", () => {
  // Break: requiring provenance on commissioned, or dropping commissioned from the licence enum, rejects the stored ran image.
  const file = JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/words.json"), "utf8"),
  ) as { words: Array<{ id: string; art: object | null }> };
  const ran = file.words.find((word) => word.id === "ran");
  assert.ok(ran);
  assert.ok(ran.art);
  assert.equal(Object.hasOwn(ran.art, "provenance"), false);
  const parsed = Artwork.safeParse(ran.art);
  assert.equal(parsed.success, true);
  if (!parsed.success) {
    return;
  }
  assert.equal(parsed.data.license, "commissioned");
  assert.equal(parsed.data.provenance, undefined);
  assert.equal(parsed.data.src, "/images/words/ran.webp");
  assert.equal(parsed.data.width, 800);
  assert.equal(parsed.data.height, 800);
  assert.deepEqual(parsed.data.alt, {
    ar: "لوحة اسم مكتوب عليها بالقبطي",
    en: "A name plate written in Coptic",
  });
  assert.equal(parsed.data.style, "illustration");
});

test("ai-generated with no provenance does not parse", () => {
  // Break: leaving provenance optional when the licence is ai-generated accepts a generated image with nothing recorded.
  const parsed = Artwork.safeParse({
    ...ranFields,
    license: "ai-generated",
  });
  assert.equal(parsed.success, false);
});

test("ai-generated with an empty field or a date that is not YYYY-MM-DD does not parse", () => {
  // Break: accepting an empty model, an empty prompt, an empty date, or a date that is not YYYY-MM-DD stores a generated image with no usable provenance.
  const emptyModel = Artwork.safeParse({
    ...ranFields,
    license: "ai-generated",
    provenance: { model: "", prompt: "a painted name plate", date: "2026-12-10" },
  });
  assert.equal(emptyModel.success, false);

  const emptyPrompt = Artwork.safeParse({
    ...ranFields,
    license: "ai-generated",
    provenance: { model: "fixture-model", prompt: "", date: "2026-12-10" },
  });
  assert.equal(emptyPrompt.success, false);

  const emptyDate = Artwork.safeParse({
    ...ranFields,
    license: "ai-generated",
    provenance: { model: "fixture-model", prompt: "a painted name plate", date: "" },
  });
  assert.equal(emptyDate.success, false);

  const dayFirst = Artwork.safeParse({
    ...ranFields,
    license: "ai-generated",
    provenance: { model: "fixture-model", prompt: "a painted name plate", date: "10-12-2026" },
  });
  assert.equal(dayFirst.success, false);

  const datetime = Artwork.safeParse({
    ...ranFields,
    license: "ai-generated",
    provenance: {
      model: "fixture-model",
      prompt: "a painted name plate",
      date: "2026-12-10T00:00:00Z",
    },
  });
  assert.equal(datetime.success, false);
});

test("a filled ai-generated artwork parses to the provenance literals", () => {
  // Break: dropping ai-generated from the licence enum, or rejecting a filled provenance object, blocks a generated image that records its model, prompt, and date.
  const parsed = Artwork.safeParse({
    ...ranFields,
    license: "ai-generated",
    provenance: {
      model: "fixture-model",
      prompt: "a painted name plate",
      date: "2026-12-10",
    },
  });
  assert.equal(parsed.success, true);
  if (!parsed.success) {
    return;
  }
  assert.equal(parsed.data.license, "ai-generated");
  assert.ok(parsed.data.provenance);
  assert.equal(parsed.data.provenance.model, "fixture-model");
  assert.equal(parsed.data.provenance.prompt, "a painted name plate");
  assert.equal(parsed.data.provenance.date, "2026-12-10");
  assert.equal(parsed.data.src, "/images/words/ran.webp");
  assert.equal(parsed.data.width, 800);
  assert.equal(parsed.data.height, 800);
  assert.deepEqual(parsed.data.alt, {
    ar: "لوحة اسم مكتوب عليها بالقبطي",
    en: "A name plate written in Coptic",
  });
  assert.equal(parsed.data.style, "illustration");
});

test("a licence outside the seven values does not parse", () => {
  // Break: accepting a licence string outside the seven values lets an unlisted licence through.
  const parsed = Artwork.safeParse({
    ...ranFields,
    license: "not-a-licence",
  });
  assert.equal(parsed.success, false);
});
