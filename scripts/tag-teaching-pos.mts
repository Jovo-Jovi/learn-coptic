/**
 * Tags partOfSpeech on teaching lexicon rows (kind lexicon, translit.ar non-empty).
 * A tag is copied only when every matching dictionary headword shares one mapPos
 * result. Default is a dry-run. `--write` edits words.json only when none are undecided.
 * Reads the two JSON files only when this file is the process entry point.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Combining marks stripped by normalizeCoptic. Copied from scripts/harvest-thabet.mjs. */
export const COMBINING = /[\u0300-\u036F]/gu;

const PART_OF_SPEECH_TAGS = [
  "noun",
  "verb",
  "pronoun",
  "adjective",
  "preposition",
  "particle",
] as const;

export type PartOfSpeechTag = (typeof PART_OF_SPEECH_TAGS)[number];

export type DictionarySense = {
  part_of_speech?: unknown;
};

/** Headword plus senses. `variants` may be present on the file and are never read. */
export type DictionaryHeadword = {
  headword?: unknown;
  senses?: readonly DictionarySense[] | null;
  variants?: unknown;
};

export type LexiconRow = {
  id: string;
  kind: string;
  normalized: string;
  translit?: { ar?: string } | null;
  partOfSpeech?: string;
};

export type PartOfSpeechDecision = {
  already: string[];
  unique: { id: string; partOfSpeech: PartOfSpeechTag }[];
  undecided: string[];
};

const ALLOWED_TAGS = new Set<string>(PART_OF_SPEECH_TAGS);

export function normalizeCoptic(text: string): string {
  return text.replace(COMBINING, "");
}

/** Spreadsheet jinkim is ASCII ` before the letter; store combining grave after. */
export function convertBacktickJinkim(s: string): string {
  return s.replace(/`([\u2C80-\u2CFF\u03E2-\u03EF])/gu, (_, ch: string) => `${ch}\u0300`);
}

export function extractCoptic(headword: string): string {
  let s = convertBacktickJinkim(String(headword).trim());
  s = s.replace(/\([^)]*\)/g, " ");
  s = s.replace(/\([^)]*$/g, " ");
  s = s.split(/\s*[=,;\/|]\s*/)[0] ?? "";
  return (s.trim().split(/\s+/)[0] ?? "").trim();
}

export function mapPos(
  senses: readonly DictionarySense[] | null | undefined,
): PartOfSpeechTag | null {
  const mapped = new Set<PartOfSpeechTag>();
  for (const sense of senses ?? []) {
    const raw = String(sense.part_of_speech ?? "");
    if (/فعل/.test(raw)) mapped.add("verb");
    else if (/ضمير/.test(raw)) mapped.add("pronoun");
    else if (/صفة|نعت/.test(raw)) mapped.add("adjective");
    else if (/جر/.test(raw)) mapped.add("preposition");
    else if (/أداة/.test(raw)) mapped.add("particle");
    else if (/اسم/.test(raw)) mapped.add("noun");
  }
  if (mapped.size === 1) {
    const tag = [...mapped][0];
    return tag ?? null;
  }
  return null;
}

export function isScriptEntry(argv: readonly string[], metaUrl: string): boolean {
  let scriptPath: string;
  try {
    scriptPath = fileURLToPath(metaUrl);
  } catch {
    return false;
  }
  return argv.some((arg) => {
    if (!arg.includes("tag-teaching-pos.")) return false;
    try {
      const candidate = resolve(arg);
      return candidate === scriptPath || pathToFileURL(candidate).href === metaUrl;
    } catch {
      return false;
    }
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPartOfSpeechTag(value: string): value is PartOfSpeechTag {
  return ALLOWED_TAGS.has(value);
}

function isTeachingLexicon(word: LexiconRow): boolean {
  return word.kind === "lexicon" && (word.translit?.ar?.length ?? 0) > 0;
}

function storedPartOfSpeech(word: LexiconRow): string | undefined {
  return typeof word.partOfSpeech === "string" && word.partOfSpeech.length > 0
    ? word.partOfSpeech
    : undefined;
}

function classifyHeadword(row: DictionaryHeadword): PartOfSpeechTag | null {
  if (row.senses != null && !Array.isArray(row.senses)) return null;
  return mapPos(row.senses);
}

function agreedTag(tags: readonly (PartOfSpeechTag | null)[]): PartOfSpeechTag | null {
  const first = tags[0];
  if (!first) return null;
  return tags.every((tag) => tag === first) ? first : null;
}

export function decidePartOfSpeech(
  words: readonly LexiconRow[],
  dictionary: readonly DictionaryHeadword[],
): PartOfSpeechDecision {
  const byNormalized = new Map<string, DictionaryHeadword[]>();
  for (const row of dictionary) {
    if (typeof row.headword !== "string") continue;
    const key = normalizeCoptic(extractCoptic(row.headword));
    const list = byNormalized.get(key);
    if (list) list.push(row);
    else byNormalized.set(key, [row]);
  }

  const already: string[] = [];
  const unique: { id: string; partOfSpeech: PartOfSpeechTag }[] = [];
  const undecided: string[] = [];

  for (const word of words) {
    if (!isTeachingLexicon(word)) continue;
    if (typeof word.id !== "string" || word.id.length === 0) {
      throw new Error("teaching lexicon row has no id");
    }
    if (storedPartOfSpeech(word)) {
      already.push(word.id);
      continue;
    }
    const matches = byNormalized.get(word.normalized) ?? [];
    if (matches.length === 0) {
      undecided.push(word.id);
      continue;
    }
    const agreed = agreedTag(matches.map((row) => classifyHeadword(row)));
    if (!agreed) {
      undecided.push(word.id);
      continue;
    }
    unique.push({ id: word.id, partOfSpeech: agreed });
  }

  return { already, unique, undecided };
}

export function formatPartOfSpeechReport(decision: PartOfSpeechDecision): string {
  return [
    formatLine("already", decision.already),
    formatLine("unique", decision.unique.map((row) => row.id)),
    formatLine("undecided", decision.undecided),
  ].join("\n");
}

function formatLine(label: string, ids: readonly string[]): string {
  return ids.length === 0 ? `${label}:` : `${label}: ${ids.join(" ")}`;
}

type WordSpan = {
  id: string;
  start: number;
  end: number;
  artAt: number;
  artIndent: string;
  newline: string;
};

function wordSpans(text: string): WordSpan[] | null {
  const spans: WordSpan[] = [];
  let depth = 0;
  let inString = false;
  let escape = false;
  let wordStart = -1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === "\\") {
        escape = true;
        continue;
      }
      if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === "{") {
      if (depth === 1) wordStart = i;
      depth += 1;
      continue;
    }
    if (ch === "}") {
      depth -= 1;
      if (depth === 1 && wordStart >= 0) {
        const slice = text.slice(wordStart, i + 1);
        const idMatch = /^\{\s*"id"\s*:\s*"([^"\\]+)"/.exec(slice);
        if (!idMatch?.[1]) return null;
        const art = artInsertPoint(slice);
        spans.push({
          id: idMatch[1],
          start: wordStart,
          end: i + 1,
          artAt: art?.at ?? -1,
          artIndent: art?.indent ?? "",
          newline: art?.newline ?? "\n",
        });
        wordStart = -1;
      }
    }
  }
  return spans;
}

function artInsertPoint(slice: string): { at: number; indent: string; newline: string } | null {
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = 0; i < slice.length; i++) {
    const ch = slice[i];
    if (inString) {
      if (escape) {
        escape = false;
        continue;
      }
      if (ch === "\\") {
        escape = true;
        continue;
      }
      if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      if (depth === 1 && slice.startsWith('"art"', i) && colonAfter(slice, i + 5)) {
        let at = i;
        while (at > 0 && (slice[at - 1] === " " || slice[at - 1] === "\t")) at -= 1;
        if (slice[at - 1] !== "\n") return null;
        const newline = at >= 2 && slice[at - 2] === "\r" ? "\r\n" : "\n";
        return { at, indent: slice.slice(at, i), newline };
      }
      inString = true;
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") depth -= 1;
  }
  return null;
}

function colonAfter(slice: string, from: number): boolean {
  let k = from;
  while (k < slice.length) {
    const ch = slice[k];
    if (ch !== " " && ch !== "\t" && ch !== "\n" && ch !== "\r") break;
    k += 1;
  }
  return slice[k] === ":";
}

function insertPartOfSpeech(
  text: string,
  unique: readonly { id: string; partOfSpeech: PartOfSpeechTag }[],
): string | null {
  const spans = wordSpans(text);
  if (!spans) return null;
  const byId = new Map<string, WordSpan>();
  for (const span of spans) {
    if (byId.has(span.id)) return null;
    byId.set(span.id, span);
  }
  const edits: { at: number; text: string }[] = [];
  for (const row of unique) {
    if (!isPartOfSpeechTag(row.partOfSpeech)) return null;
    const span = byId.get(row.id);
    if (!span || span.artAt < 0) return null;
    edits.push({
      at: span.start + span.artAt,
      text: `${span.artIndent}"partOfSpeech": ${JSON.stringify(row.partOfSpeech)},${span.newline}`,
    });
  }
  edits.sort((a, b) => b.at - a.at);
  let next = text;
  for (const edit of edits) {
    next = next.slice(0, edit.at) + edit.text + next.slice(edit.at);
  }
  return next;
}

function wordsUnchangedApartFromPartOfSpeech(
  beforeText: string,
  afterText: string,
  unique: readonly { id: string; partOfSpeech: PartOfSpeechTag }[],
): boolean {
  let before: unknown;
  let after: unknown;
  try {
    before = JSON.parse(beforeText);
    after = JSON.parse(afterText);
  } catch {
    return false;
  }
  if (!isRecord(before) || !isRecord(after)) return false;
  if (!Array.isArray(before.words) || !Array.isArray(after.words)) return false;
  const beforeKeys = Object.keys(before).sort();
  const afterKeys = Object.keys(after).sort();
  if (beforeKeys.join("\0") !== afterKeys.join("\0")) return false;
  for (const key of beforeKeys) {
    if (key === "words") continue;
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) return false;
  }
  if (before.words.length !== after.words.length) return false;

  const expected = new Map(unique.map((row) => [row.id, row.partOfSpeech]));
  const seen = new Set<string>();
  for (let i = 0; i < before.words.length; i++) {
    const left = before.words[i];
    const right = after.words[i];
    if (!isRecord(left) || !isRecord(right)) return false;
    if (typeof left.id !== "string" || left.id !== right.id) return false;
    if (seen.has(left.id)) return false;
    seen.add(left.id);
    const tag = expected.get(left.id);
    if (tag) {
      if (Object.hasOwn(left, "partOfSpeech")) return false;
      if (right.partOfSpeech !== tag) return false;
      const rest: Record<string, unknown> = { ...right };
      delete rest.partOfSpeech;
      if (JSON.stringify(rest) !== JSON.stringify(left)) return false;
    } else if (JSON.stringify(left) !== JSON.stringify(right)) {
      return false;
    }
  }
  for (const id of expected.keys()) {
    if (!seen.has(id)) return false;
  }
  return true;
}

export function writePartOfSpeech(originalText: string, decision: PartOfSpeechDecision): string {
  if (decision.undecided.length > 0 || decision.unique.length === 0) return originalText;
  const inserted = insertPartOfSpeech(originalText, decision.unique);
  if (inserted === null) return originalText;
  if (!wordsUnchangedApartFromPartOfSpeech(originalText, inserted, decision.unique)) {
    return originalText;
  }
  return inserted;
}

function readJson(url: URL): unknown {
  return JSON.parse(readFileSync(url, "utf8"));
}

function lexiconRows(value: unknown): LexiconRow[] {
  if (!isRecord(value) || !Array.isArray(value.words)) {
    throw new Error("words.json has no words array");
  }
  return value.words.map((row, index) => {
    if (!isRecord(row)) throw new Error(`words.json row ${index} is not an object`);
    if (typeof row.id !== "string" || row.id.length === 0) {
      throw new Error(`words.json row ${index} has no id`);
    }
    if (typeof row.kind !== "string" || typeof row.normalized !== "string") {
      throw new Error(`words.json row ${row.id} is missing kind or normalized`);
    }
    const translit = isRecord(row.translit) ? row.translit : undefined;
    const ar = translit && typeof translit.ar === "string" ? translit.ar : undefined;
    const partOfSpeech = typeof row.partOfSpeech === "string" ? row.partOfSpeech : undefined;
    return {
      id: row.id,
      kind: row.kind,
      normalized: row.normalized,
      translit: ar === undefined ? undefined : { ar },
      partOfSpeech,
    };
  });
}

function dictionaryRows(value: unknown): DictionaryHeadword[] {
  if (!isRecord(value) || !Array.isArray(value.entries)) {
    throw new Error("dictionary JSON has no entries array");
  }
  return value.entries.map((row) => {
    if (!isRecord(row)) return {};
    const senses = Array.isArray(row.senses) ? (row.senses as DictionarySense[]) : null;
    return { headword: row.headword, senses };
  });
}

function main(): void {
  const wordsUrl = new URL("../src/data/json/words.json", import.meta.url);
  const dictionaryUrl = new URL(
    "../docs/dictionary/coptic_arabic_dictionary_dataset/output/coptic_arabic_dictionary.json",
    import.meta.url,
  );
  const wordsText = readFileSync(wordsUrl, "utf8");
  const decision = decidePartOfSpeech(lexiconRows(JSON.parse(wordsText)), dictionaryRows(readJson(dictionaryUrl)));
  console.log(formatPartOfSpeechReport(decision));
  if (decision.undecided.length > 0) {
    process.exitCode = 1;
    return;
  }
  if (!process.argv.includes("--write")) return;
  const next = writePartOfSpeech(wordsText, decision);
  if (decision.unique.length > 0 && next === wordsText) {
    process.exitCode = 1;
    return;
  }
  if (next === wordsText) return;
  writeFileSync(wordsUrl, next);
  const written = readFileSync(wordsUrl, "utf8");
  if (written !== next || !wordsUnchangedApartFromPartOfSpeech(wordsText, written, decision.unique)) {
    writeFileSync(wordsUrl, wordsText);
    process.exitCode = 1;
  }
}

if (isScriptEntry(process.argv, import.meta.url)) {
  main();
}
