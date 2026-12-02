import assert from "node:assert/strict";
import test from "node:test";
import {
  boxCounts,
  dueCardIds,
  ensureCards,
  gradeCard,
  loadLeitner,
  pickCardId,
  resetLeitner,
  saveLeitner,
  type LeitnerBox,
  type LeitnerState,
} from "../src/lib/leitner";
import { LEITNER_KEY } from "../src/lib/theme";

const EMPTY: LeitnerState = { v: 1, cards: {} };

test("gradeCard applies the five duration literals", () => {
  const now = 1_700_000_000_000;
  const graded = (box: LeitnerBox, correct: boolean) =>
    gradeCard(cardState("id", box, 0), "id", correct, now).cards.id;

  assert.deepEqual(graded(1, true), { box: 2, due: now + 86400000 });
  assert.deepEqual(graded(2, true), { box: 3, due: now + 259200000 });
  assert.deepEqual(graded(3, true), { box: 4, due: now + 604800000 });
  assert.deepEqual(graded(4, true), { box: 5, due: now + 1209600000 });
  assert.deepEqual(graded(5, true), { box: 5, due: now + 1209600000 });
  assert.deepEqual(graded(5, false), { box: 1, due: now + 0 });

  assert.deepEqual(gradeCard(EMPTY, "absent", true, now).cards.absent, {
    box: 2,
    due: now + 86400000,
  });
  assert.deepEqual(gradeCard(EMPTY, "absent", false, now).cards.absent, {
    box: 1,
    due: now + 0,
  });
});

test("ensureCards adds only a missing id", () => {
  const now = 50;
  const existing = cardState("kept", 4, 7);
  const next = ensureCards(existing, ["kept", "added"], now);

  assert.deepEqual(next.cards.added, { box: 1, due: now });
  assert.deepEqual(next.cards.kept, { box: 4, due: 7 });
});

test("dueCardIds includes a due equal to now and a missing id", () => {
  const now = 100;
  const state: LeitnerState = {
    v: 1,
    cards: {
      equal: { box: 2, due: now },
      later: { box: 3, due: now + 1 },
    },
  };

  assert.deepEqual(dueCardIds(state, ["equal", "later", "missing"], now), [
    "equal",
    "missing",
  ]);
});

test("pickCardId returns null when every listed due is after now", () => {
  const now = 100;
  const state: LeitnerState = {
    v: 1,
    cards: {
      first: { box: 1, due: now + 1 },
      second: { box: 5, due: now + 1 },
    },
  };

  assert.equal(pickCardId(state, ["first", "second"], now), null);
});

test("pickCardId returns the single lowest due box", () => {
  const now = 100;
  const state: LeitnerState = {
    v: 1,
    cards: {
      early: { box: 1, due: now + 1 },
      low: { box: 2, due: now },
      mid: { box: 4, due: now },
      high: { box: 5, due: now - 5 },
    },
  };

  assert.equal(pickCardId(state, ["early", "high", "mid", "low"], now), "low");
});

test("boxCounts counts a missing listed id in box 1", () => {
  const state: LeitnerState = {
    v: 1,
    cards: {
      one: { box: 2, due: 0 },
      two: { box: 2, due: 3 },
      five: { box: 5, due: 0 },
      hidden: { box: 4, due: 8 },
    },
  };

  assert.deepEqual(boxCounts(state, ["one", "two", "five", "ghost"]), {
    1: 1,
    2: 2,
    3: 0,
    4: 0,
    5: 1,
  });
});

test("loadLeitner keeps a valid card and drops invalid rows", (t) => {
  const stored = installStorage();
  t.after(() => {
    // @ts-expect-error TS2790 — cleanup is delete globalThis.window
    delete globalThis.window;
  });

  assert.deepEqual(loadLeitner(), EMPTY);

  stored[LEITNER_KEY] = "{";
  assert.deepEqual(loadLeitner(), EMPTY);

  stored[LEITNER_KEY] = JSON.stringify({
    v: 2,
    cards: { kept: { box: 1, due: 1 } },
  });
  assert.deepEqual(loadLeitner(), EMPTY);

  stored[LEITNER_KEY] = JSON.stringify({ v: 1, cards: null });
  assert.deepEqual(loadLeitner(), EMPTY);

  stored[LEITNER_KEY] = JSON.stringify({
    v: 1,
    cards: {
      kept: { box: 4, due: 9 },
      badBox: { box: 6, due: 9 },
      badDue: { box: 2, due: "9" },
      gone: null,
    },
  });
  assert.deepEqual(loadLeitner(), {
    v: 1,
    cards: { kept: { box: 4, due: 9 } },
  });
});

test("saveLeitner writes the state under LEITNER_KEY", (t) => {
  const stored = installStorage();
  t.after(() => {
    // @ts-expect-error TS2790 — cleanup is delete globalThis.window
    delete globalThis.window;
  });
  const state = cardState("kept", 3, 11);

  saveLeitner(state);

  assert.deepEqual(Object.keys(stored), [LEITNER_KEY]);
  assert.equal(stored[LEITNER_KEY], '{"v":1,"cards":{"kept":{"box":3,"due":11}}}');
});

test("resetLeitner returns an empty state and writes LEITNER_KEY", (t) => {
  const stored = installStorage();
  t.after(() => {
    // @ts-expect-error TS2790 — cleanup is delete globalThis.window
    delete globalThis.window;
  });
  stored[LEITNER_KEY] = '{"v":1,"cards":{"kept":{"box":2,"due":5}}}';

  const next = resetLeitner();

  assert.deepEqual(next, EMPTY);
  assert.equal(stored[LEITNER_KEY], '{"v":1,"cards":{}}');
});

function cardState(id: string, box: LeitnerBox, due: number): LeitnerState {
  return { v: 1, cards: { [id]: { box, due } } };
}

function installStorage(): { [key: string]: string } {
  const stored: { [key: string]: string } = {};
  globalThis.window = {
    localStorage: {
      getItem(key: string) {
        return Object.hasOwn(stored, key) ? (stored[key] ?? null) : null;
      },
      setItem(key: string, value: string) {
        stored[key] = value;
      },
    },
  } as unknown as Window & typeof globalThis;
  return stored;
}
