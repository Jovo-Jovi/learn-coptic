import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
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
