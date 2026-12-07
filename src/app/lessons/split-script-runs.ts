/** One stored string, split so each Coptic or Latin run can sit in its own LTR isolate. */

export type ScriptRun =
  | { kind: "plain"; value: string }
  | { kind: "coptic"; value: string }
  | { kind: "latin"; value: string };

export type LargeCoptic = { field: string; run: number };

function isCopticLetter(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  return (cp >= 0x2c80 && cp <= 0x2cff) || (cp >= 0x03e2 && cp <= 0x03ef);
}

function isArabic(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  return (
    (cp >= 0x0600 && cp <= 0x06ff) ||
    (cp >= 0x0750 && cp <= 0x077f) ||
    (cp >= 0x08a0 && cp <= 0x08ff) ||
    (cp >= 0xfb50 && cp <= 0xfdff) ||
    (cp >= 0xfe70 && cp <= 0xfeff)
  );
}

function isLatinLetter(ch: string): boolean {
  const cp = ch.codePointAt(0) ?? 0;
  return (cp >= 0x41 && cp <= 0x5a) || (cp >= 0x61 && cp <= 0x7a);
}

function pushRun(out: ScriptRun[], kind: ScriptRun["kind"], value: string) {
  if (!value) return;
  const prev = out[out.length - 1];
  if (prev && prev.kind === kind) prev.value += value;
  else out.push({ kind, value });
}

/**
 * Coptic stays one run across the spaces and marks between its letters.
 * A Latin word, including a preceding "(", stays one run. Arabic stays plain.
 */
export function splitScriptRuns(text: string): ScriptRun[] {
  const chars = [...text];
  const out: ScriptRun[] = [];
  let i = 0;

  while (i < chars.length) {
    const ch = chars[i] ?? "";
    if (isCopticLetter(ch)) {
      let raw = "";
      while (i < chars.length) {
        const next = chars[i] ?? "";
        if (isArabic(next) || isLatinLetter(next)) break;
        raw += next;
        i += 1;
      }
      const trimmed = raw.replace(/\s+$/u, "");
      pushRun(out, "coptic", trimmed);
      pushRun(out, "plain", raw.slice(trimmed.length));
      continue;
    }
    if (isLatinLetter(ch)) {
      let prefix = "";
      const prev = out[out.length - 1];
      if (prev?.kind === "plain" && prev.value.endsWith("(")) {
        prev.value = prev.value.slice(0, -1);
        prefix = "(";
        if (!prev.value) out.pop();
      }
      let raw = "";
      while (i < chars.length) {
        const next = chars[i] ?? "";
        if (isArabic(next) || isCopticLetter(next)) break;
        raw += next;
        i += 1;
      }
      const trimmed = raw.replace(/\s+$/u, "");
      pushRun(out, "latin", prefix + trimmed);
      pushRun(out, "plain", raw.slice(trimmed.length));
      continue;
    }
    pushRun(out, "plain", ch);
    i += 1;
  }

  return out;
}

function copticLetters(value: string): number {
  let count = 0;
  for (const ch of value) if (isCopticLetter(ch)) count += 1;
  return count;
}

/** The first longest Coptic run. A tie stays with the earlier field. */
export function largestCopticRun(
  fields: readonly { field: string; text: string }[],
): LargeCoptic | null {
  let best: { field: string; run: number; letters: number } | null = null;
  for (const field of fields) {
    let run = 0;
    for (const piece of splitScriptRuns(field.text)) {
      if (piece.kind !== "coptic") continue;
      const letters = copticLetters(piece.value);
      if (letters > (best?.letters ?? 0)) {
        best = { field: field.field, run, letters };
      }
      run += 1;
    }
  }
  return best ? { field: best.field, run: best.run } : null;
}
