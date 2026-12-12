import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PrayerLines } from "../src/components/PrayerLines";
import { PrayerReader } from "../src/components/PrayerReader";
import type { Prayer } from "../src/data/schema";
import { activeLineId, prayerPlayback } from "../src/features/prayer-audio";

const filePresent = { fileExists: () => true };

const storedSpans = [
  { id: "l1", startSec: 0, endSec: 4.2 },
  { id: "l2", startSec: 4.2, endSec: 7.5 },
  { id: "l3", startSec: 7.5, endSec: 13 },
];

function storedPrayer(id: string): Prayer {
  const file = JSON.parse(
    readFileSync(join(process.cwd(), "src/data/json/prayers.json"), "utf8"),
  ) as { prayers: Prayer[] };
  const prayer = file.prayers.find((row) => row.id === id);
  assert.ok(prayer);
  return prayer;
}

function passingFixture(): Prayer {
  const prayer = structuredClone(storedPrayer("khen-efran"));
  assert.ok(prayer.audio);
  return prayer;
}

test("stored khen-efran is null while the file is absent", () => {
  // Break: returning a plan while the mp3 is absent renders a player for a file that is not on disk.
  assert.equal(prayerPlayback(storedPrayer("khen-efran")), null);
});

test("khen-efran with a file returns the stored src and three spans", () => {
  // Break: stretching l3 from 13 to 18, returning the slow src, or including reciter changes the stored plan.
  assert.deepEqual(prayerPlayback(passingFixture(), filePresent), {
    src: "/audio/prayers/khen-efran.mp3",
    lines: storedSpans,
  });
});

test("activeLineId of the three stored spans", () => {
  // Break: closing the span at its end marks l1 at 4.2, and stretching the last line marks a line at 13.
  assert.equal(activeLineId(storedSpans, 0), "l1");
  assert.equal(activeLineId(storedSpans, 4.2), "l2");
  assert.equal(activeLineId(storedSpans, 7.5), "l3");
  assert.equal(activeLineId(storedSpans, 13), null);
});

test("an https src is null even when the file check passes", () => {
  // Break: accepting an https src loads an outside host.
  const prayer = passingFixture();
  assert.ok(prayer.audio);
  prayer.audio.full.src = "https://example.com/a.mp3";
  assert.equal(prayerPlayback(prayer, filePresent), null);
});

test("a doubled-slash src is null even when the file check passes", () => {
  // Break: accepting //audio/a.mp3 reads a path the allowlist does not allow.
  const prayer = passingFixture();
  assert.ok(prayer.audio);
  prayer.audio.full.src = "//audio/a.mp3";
  assert.equal(prayerPlayback(prayer, filePresent), null);
});

test("a parent-segment src is null even when the file check passes", () => {
  // Break: accepting /audio/../a.mp3 reads outside public/.
  const prayer = passingFixture();
  assert.ok(prayer.audio);
  prayer.audio.full.src = "/audio/../a.mp3";
  assert.equal(prayerPlayback(prayer, filePresent), null);
});

test("durationSec 121 is null even when the file check passes", () => {
  // Break: accepting durationSec 121 keeps a recording over 120 seconds.
  const prayer = passingFixture();
  assert.ok(prayer.audio);
  prayer.audio.full.durationSec = 121;
  assert.equal(prayerPlayback(prayer, filePresent), null);
});

test("stored lords-prayer is null", () => {
  // Break: a stored prayer with no audio still gets a playback plan.
  assert.equal(prayerPlayback(storedPrayer("lords-prayer")), null);
});

test("a line with endSec removed is null", () => {
  // Break: a line whose endSec was removed still becomes a span.
  const prayer = passingFixture();
  delete prayer.lines[0].endSec;
  assert.equal(prayerPlayback(prayer, filePresent), null);
});

test("a second line that starts before the first ends is null", () => {
  // Break: a second line that starts before the first ends still becomes a plan.
  const prayer = passingFixture();
  prayer.lines[1].startSec = 4;
  assert.equal(prayerPlayback(prayer, filePresent), null);
});

test("a last endSec past durationSec is null", () => {
  // Break: a last endSec greater than durationSec still becomes a plan.
  const prayer = passingFixture();
  prayer.lines[2].endSec = 19;
  assert.equal(prayerPlayback(prayer, filePresent), null);
});

const storedPlan = {
  src: "/audio/prayers/khen-efran.mp3",
  lines: [
    { id: "l1", startSec: 0, endSec: 4.2 },
    { id: "l2", startSec: 4.2, endSec: 7.5 },
    { id: "l3", startSec: 7.5, endSec: 13 },
  ],
};

/** Stored lines, with the prayer's own times and src replaced so the reader must use the plan. */
function readerPrayer(): Prayer {
  const prayer = structuredClone(storedPrayer("khen-efran"));
  assert.ok(prayer.audio);
  prayer.audio.full.src = "https://example.com/a.mp3";
  for (const line of prayer.lines) {
    line.startSec = 99;
    line.endSec = 100;
    for (const token of line.tokens) token.startSec = 1.4;
  }
  return prayer;
}

test("stored khen-efran renders no player", () => {
  // Break: a missing mp3 still renders audio, a play button, or a seek button.
  const html = renderToStaticMarkup(
    createElement(PrayerLines, { prayer: storedPrayer("khen-efran") }),
  );
  assert.equal(html.includes("<audio"), false);
  assert.equal(html.includes("اسمع"), false);
  assert.equal(html.includes("وقف"), false);
  assert.equal(html.includes("prayer-hl"), false);
  assert.equal(
    createHash("sha256").update(html).digest("hex"),
    "f176bae9785eb34add0b85f0f7585b430ca25efd8f10314f6b6547f3838dcd57",
  );
  assert.match(html, /<p dir="rtl" class="mt-3 text-base text-text">باسم الآب<\/p>/);
  assert.match(html, /<p dir="rtl" class="mt-3 text-base text-text">والابن<\/p>/);
  assert.match(html, /<p dir="rtl" class="mt-3 text-base text-text">والروح القدس<\/p>/);
  assert.match(
    html,
    /<p class="mt-1 text-sm text-text-dim" dir="ltr">In the name of the Father<\/p>/,
  );
  assert.equal(/<button[^>]*>باسم الآب<\/button>/.test(html), false);
});

test("a plan renders one play button and seek buttons", () => {
  // Break: the plan src is ignored, Arabic stays a paragraph, or native controls appear.
  const html = renderToStaticMarkup(
    createElement(PrayerReader, {
      prayer: readerPrayer(),
      playback: storedPlan,
      highlights: {},
    }),
  );
  const audio = html.match(/<audio\b([^>]*)>/);
  assert.ok(audio);
  const attrs = audio[1] ?? "";
  assert.match(attrs, /src="\/audio\/prayers\/khen-efran\.mp3"/);
  assert.match(attrs, /preload="none"/);
  assert.equal(/\bcontrols\b/.test(attrs), false);
  assert.equal(/\bautoplay\b/.test(attrs), false);
  assert.equal((html.match(/<audio\b/g) ?? []).length, 1);
  assert.equal(html.includes("https://example.com"), false);
  assert.equal(html.includes("khen-efran-slow"), false);
  const playAt = html.indexOf(">اسمع<");
  const olAt = html.indexOf("<ol");
  assert.ok(playAt > 0 && olAt > playAt);
  const play = html.match(/<button type="button"[^>]*>اسمع<\/button>/);
  assert.ok(play);
  assert.match(play[0], /min-h-11/);
  assert.match(play[0], /focus-visible:ring-2/);
  assert.match(play[0], /focus-visible:ring-text/);
  assert.match(play[0], /focus-visible:outline-none/);
  assert.equal(html.includes(">وقف<"), false);
  for (const arabic of ["باسم الآب", "والابن", "والروح القدس"]) {
    const seek = html.match(
      new RegExp(`<button type="button" dir="rtl"[^>]*>${arabic}</button>`),
    );
    assert.ok(seek, arabic);
    assert.match(seek[0], /mt-3/);
    assert.match(seek[0], /text-base/);
    assert.match(seek[0], /text-text/);
    assert.match(seek[0], /focus-visible:ring-2/);
    assert.equal(seek[0].includes("<p"), false);
  }
  assert.equal(/<p dir="rtl"/.test(html), false);
  assert.match(
    html,
    /<p class="mt-1 text-sm text-text-dim" dir="ltr">and the Son<\/p>/,
  );
  const lis = [...html.matchAll(/<li class="([^"]*)"/g)].map((match) => match[1]);
  assert.deepEqual(lis, [
    "card-face px-4 py-5",
    "card-face px-4 py-5",
    "card-face px-4 py-5",
  ]);
});

type Listener = (event: EventLike) => void;
type EventLike = {
  type: string;
  bubbles?: boolean;
  target?: DomNode;
  currentTarget?: DomNode;
  key?: string;
  defaultPrevented?: boolean;
  preventDefault: () => void;
  stopPropagation: () => void;
};

class DomNode {
  nodeType: number;
  nodeName: string;
  nodeValue: string | null = null;
  parentNode: DomNode | null = null;
  childNodes: DomNode[] = [];
  ownerDocument: DomNode;
  namespaceURI: string | null = null;
  attributes = new Map<string, string>();
  listeners = new Map<string, Listener[]>();
  style: Record<string, string> = {};
  paused = true;
  playCalls = 0;
  pauseCalls = 0;
  timeWrites: number[] = [];
  private timeSec = 0;

  constructor(nodeType: number, nodeName: string, owner: DomNode | null) {
    this.nodeType = nodeType;
    this.nodeName = nodeName;
    this.ownerDocument = owner ?? this;
  }

  get tagName() {
    return this.nodeName;
  }

  get firstChild() {
    return this.childNodes[0] ?? null;
  }

  get lastChild() {
    return this.childNodes[this.childNodes.length - 1] ?? null;
  }

  get nextSibling(): DomNode | null {
    if (!this.parentNode) return null;
    const index = this.parentNode.childNodes.indexOf(this);
    return this.parentNode.childNodes[index + 1] ?? null;
  }

  get currentTime() {
    return this.timeSec;
  }

  set currentTime(value: number) {
    this.timeWrites.push(value);
    this.timeSec = value;
  }

  place(seconds: number) {
    this.timeSec = seconds;
  }

  play() {
    this.playCalls += 1;
    this.paused = false;
    this.dispatchEvent(event("play"));
    return Promise.resolve();
  }

  pause() {
    this.pauseCalls += 1;
    this.paused = true;
    this.dispatchEvent(event("pause"));
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name: string) {
    return this.attributes.has(name) ? (this.attributes.get(name) ?? null) : null;
  }

  removeAttribute(name: string) {
    this.attributes.delete(name);
  }

  hasAttribute(name: string) {
    return this.attributes.has(name);
  }

  addEventListener(type: string, listener: Listener, options?: boolean | { capture?: boolean }) {
    if (typeof listener !== "function") return;
    const capture = options === true || (typeof options === "object" && options?.capture === true);
    const key = `${capture ? "c" : "b"}:${type}`;
    const list = this.listeners.get(key) ?? [];
    list.push(listener);
    this.listeners.set(key, list);
  }

  removeEventListener(type: string, listener: Listener, options?: boolean | { capture?: boolean }) {
    if (typeof listener !== "function") return;
    const capture = options === true || (typeof options === "object" && options?.capture === true);
    const key = `${capture ? "c" : "b"}:${type}`;
    const list = this.listeners.get(key) ?? [];
    this.listeners.set(
      key,
      list.filter((fn) => fn !== listener),
    );
  }

  dispatchEvent(next: EventLike) {
    next.target = this;
    const chain: DomNode[] = [this];
    if (next.bubbles) {
      let parent = this.parentNode;
      while (parent) {
        chain.push(parent);
        parent = parent.parentNode;
      }
    }
    for (const node of chain) {
      next.currentTarget = node;
      const list = node.listeners.get(`b:${next.type}`) ?? [];
      for (const fn of [...list]) fn(next);
    }
    return true;
  }

  appendChild(child: DomNode) {
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  insertBefore(child: DomNode, before: DomNode | null) {
    if (!before) return this.appendChild(child);
    if (child.parentNode) child.parentNode.removeChild(child);
    const index = this.childNodes.indexOf(before);
    child.parentNode = this;
    if (index < 0) this.childNodes.push(child);
    else this.childNodes.splice(index, 0, child);
    return child;
  }

  removeChild(child: DomNode) {
    const index = this.childNodes.indexOf(child);
    if (index >= 0) this.childNodes.splice(index, 1);
    child.parentNode = null;
    return child;
  }

  set textContent(value: string) {
    this.childNodes = [];
    if (value !== "") this.appendChild(this.ownerDocument.createText(value));
  }

  get textContent(): string {
    if (this.nodeType === 3) return this.nodeValue ?? "";
    return this.childNodes.map((child) => child.textContent).join("");
  }

  createElement(tag: string) {
    return new DomNode(1, tag.toUpperCase(), this.ownerDocument);
  }

  createText(value: string) {
    const text = new DomNode(3, "#text", this.ownerDocument);
    text.nodeValue = value;
    return text;
  }

  createTextNode(value: string) {
    return this.createText(String(value));
  }
}

function event(type: string, bubbles = false): EventLike {
  return {
    type,
    bubbles,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    stopPropagation() {},
  };
}

const windowListeners = new Map<string, Listener[]>();

function installDom() {
  const doc = new DomNode(9, "#document", null);
  doc.ownerDocument = doc;
  const win = {
    document: doc,
    HTMLIFrameElement: function HTMLIFrameElement() {},
    addEventListener(type: string, listener: Listener) {
      if (typeof listener !== "function") return;
      const list = windowListeners.get(type) ?? [];
      list.push(listener);
      windowListeners.set(type, list);
    },
    removeEventListener(type: string, listener: Listener) {
      const list = windowListeners.get(type) ?? [];
      windowListeners.set(
        type,
        list.filter((fn) => fn !== listener),
      );
    },
  };
  const globals = globalThis as {
    window?: unknown;
    document?: unknown;
    IS_REACT_ACT_ENVIRONMENT?: boolean;
  };
  globals.window = win;
  globals.document = doc;
  globals.IS_REACT_ACT_ENVIRONMENT = true;
  return doc;
}

function click(node: DomNode) {
  node.dispatchEvent(event("click", true));
}

function elements(root: DomNode, tag: string): DomNode[] {
  const out: DomNode[] = [];
  function walk(node: DomNode) {
    for (const child of node.childNodes) {
      if (child.nodeType === 1 && child.nodeName === tag) out.push(child);
      walk(child);
    }
  }
  walk(root);
  return out;
}

function buttonByText(root: DomNode, label: string) {
  return elements(root, "BUTTON").find((button) => button.textContent === label);
}

function liByText(root: DomNode, label: string) {
  return elements(root, "LI").find((item) => item.textContent.includes(label));
}

function hasWash(node: DomNode | undefined) {
  return (node?.getAttribute("class") ?? "").split(/\s+/).includes("prayer-hl");
}

async function mountPlan() {
  installDom();
  const { createRoot } = await import("react-dom/client");
  const doc = (globalThis as unknown as { document: DomNode }).document;
  const container = doc.createElement("div");
  const root = createRoot(container as unknown as HTMLElement);
  await act(async () => {
    root.render(
      createElement(PrayerReader, {
        prayer: readerPrayer(),
        playback: storedPlan,
        highlights: { "l1:0": "الآب" },
        captions: { "l1:0": "باسم / في" },
      }),
    );
  });
  const audio = elements(container, "AUDIO")[0];
  assert.ok(audio);
  return {
    container,
    audio,
    async unmount() {
      await act(async () => {
        root.unmount();
      });
    },
  };
}

test("اسمع calls play and وقف calls pause without rewinding", async () => {
  // Break: pause sets currentTime to 0, or the paused label still says اسمع.
  const mounted = await mountPlan();
  try {
    const play = buttonByText(mounted.container, "اسمع");
    assert.ok(play);
    await act(async () => {
      click(play);
    });
    assert.equal(mounted.audio.playCalls, 1);
    assert.equal(mounted.audio.pauseCalls, 0);
    assert.deepEqual(mounted.audio.timeWrites, []);
    assert.equal(buttonByText(mounted.container, "وقف")?.textContent, "وقف");
    mounted.audio.place(4.2);
    const pause = buttonByText(mounted.container, "وقف");
    assert.ok(pause);
    await act(async () => {
      click(pause);
    });
    assert.equal(mounted.audio.pauseCalls, 1);
    assert.equal(mounted.audio.playCalls, 1);
    assert.deepEqual(mounted.audio.timeWrites, []);
    assert.equal(mounted.audio.currentTime, 4.2);
    assert.equal(buttonByText(mounted.container, "اسمع")?.textContent, "اسمع");
  } finally {
    await mounted.unmount();
  }
});

test("timeupdate marks the one plan span and does not stretch the last line", async () => {
  // Break: time 4.2 stays on the first line, or time 13 and 17 still wash the last line.
  const mounted = await mountPlan();
  try {
    const play = buttonByText(mounted.container, "اسمع");
    assert.ok(play);
    await act(async () => {
      click(play);
    });
    async function at(seconds: number) {
      mounted.audio.place(seconds);
      await act(async () => {
        mounted.audio.dispatchEvent(event("timeupdate"));
      });
    }
    await at(0);
    assert.equal(hasWash(liByText(mounted.container, "باسم الآب")), true);
    assert.equal(hasWash(liByText(mounted.container, "والابن")), false);
    assert.equal(hasWash(liByText(mounted.container, "والروح القدس")), false);
    await at(4.2);
    assert.equal(hasWash(liByText(mounted.container, "باسم الآب")), false);
    assert.equal(hasWash(liByText(mounted.container, "والابن")), true);
    assert.equal(hasWash(liByText(mounted.container, "والروح القدس")), false);
    await at(7.5);
    assert.equal(hasWash(liByText(mounted.container, "باسم الآب")), false);
    assert.equal(hasWash(liByText(mounted.container, "والابن")), false);
    assert.equal(hasWash(liByText(mounted.container, "والروح القدس")), true);
    await at(13);
    assert.equal(hasWash(liByText(mounted.container, "باسم الآب")), false);
    assert.equal(hasWash(liByText(mounted.container, "والابن")), false);
    assert.equal(hasWash(liByText(mounted.container, "والروح القدس")), false);
    await at(17);
    assert.equal(hasWash(liByText(mounted.container, "باسم الآب")), false);
    assert.equal(hasWash(liByText(mounted.container, "والابن")), false);
    assert.equal(hasWash(liByText(mounted.container, "والروح القدس")), false);
  } finally {
    await mounted.unmount();
  }
});

test("a seek sets that line's start and calls neither play nor pause", async () => {
  // Break: seeking starts playback, pauses it, or uses a token time instead of the plan.
  const mounted = await mountPlan();
  try {
    const seek = buttonByText(mounted.container, "والابن");
    assert.ok(seek);
    await act(async () => {
      click(seek);
    });
    assert.deepEqual(mounted.audio.timeWrites, [4.2]);
    assert.equal(mounted.audio.currentTime, 4.2);
    assert.equal(mounted.audio.playCalls, 0);
    assert.equal(mounted.audio.pauseCalls, 0);
    assert.equal(hasWash(liByText(mounted.container, "والابن")), false);
  } finally {
    await mounted.unmount();
  }
});

test("a token still opens, closes, and Escape clears it", async () => {
  // Break: the Arabic seek button swallows the token, or Escape leaves the gloss open.
  const mounted = await mountPlan();
  try {
    const token = elements(mounted.container, "BUTTON").find((button) =>
      button.textContent.includes("Ϧⲉⲛ"),
    );
    assert.ok(token);
    await act(async () => {
      click(token);
    });
    assert.equal(token.getAttribute("aria-pressed"), "true");
    const arabic = buttonByText(mounted.container, "باسم الآب");
    assert.ok(arabic);
    assert.equal(elements(arabic, "MARK").length, 1);
    assert.equal(elements(arabic, "P").length, 0);
    assert.equal(elements(arabic, "BUTTON").length, 0);
    assert.match(arabic.textContent, /الآب/);
    assert.match(mounted.container.textContent, /باسم \/ في/);
    await act(async () => {
      click(token);
    });
    assert.equal(token.getAttribute("aria-pressed"), "false");
    assert.equal(elements(buttonByText(mounted.container, "باسم الآب") ?? arabic, "MARK").length, 0);
    await act(async () => {
      click(token);
    });
    assert.equal(token.getAttribute("aria-pressed"), "true");
    const listeners = windowListeners.get("keydown") ?? [];
    const escape = event("keydown");
    escape.key = "Escape";
    await act(async () => {
      for (const fn of [...listeners]) fn(escape);
    });
    assert.equal(token.getAttribute("aria-pressed"), "false");
    assert.equal(
      elements(buttonByText(mounted.container, "باسم الآب") ?? arabic, "MARK").length,
      0,
    );
    assert.equal(mounted.container.textContent.includes("باسم / في"), false);
  } finally {
    await mounted.unmount();
  }
});
