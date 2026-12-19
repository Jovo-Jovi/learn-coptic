# Development journal — learn-coptic

DEV_OS's journal, append-only, newest last. The project's own `docs/journal.md` (newest first) is kept and still
updated by every task (OD-06).

## 2026-11-25 — DEV_OS adopted

DEV_OS was added to learn-coptic, live in production since S9. The confirmed brief (`.devos/adopt/brief.md`) set the
stage to production, profile A, no personal data. The blueprint wrote DEV_OS's documents beside the project's own,
carried the project's 23 ADRs into `docs/DECISIONS.md` as OD-10 to OD-32 and its glossary into `docs/GLOSSARY.md`
(the originals stay in `docs/before-adopt/`), declared the three browser-storage and form zones the code already has
in `docs/BOUNDARY_MODEL.md`, and planned the open work as T01–T12 in `docs/PHASES.md`. Nothing in the product changed.
Fence T01 makes DEV_OS's checks run on the code as it is.

## 2026-12-01 — T01 carried out OD-34

T01 carried out OD-34 (the five required checks run with npm; dependencies moved only inside their current majors; no `pnpm-lock.yaml`). The developer's merge of G-Checks records S17. No Vercel setting is required. The next product task is T02. `ci` on `main` stays red until that merge.

## 2026-12-02 — T02 unit tests

T02 added the Leitner, Coptic-normalising, and search unit tests in `tests/leitner.test.ts`, `tests/coptic-text.test.ts`, and `tests/search-core.test.ts`. The next task is T03. S17's GATE stays the developer's merge of G-Checks and is not ticked in this task.

## 2026-12-02 — T03 unit tests

T03 added the prayer-tokenizer, affix-peel, and Arabic-highlighting unit tests in `tests/prayer-tokenize.test.ts`, `tests/coptic-affix.test.ts`, and `tests/arabic-highlight.test.ts`. The next task is T04. S17's GATE stays the developer's merge of G-Checks and is not ticked in this task.

## 2026-12-02 — T04 browser evidence

T04 added `@playwright/test` and `@axe-core/playwright` and one end-to-end test of the core flow in `e2e/core-flow.spec.ts`. The next task is T05. S17's GATE stays the developer's merge of G-Checks and is not ticked in this task. G-Tests is the developer's merge of this unit and is not ticked in `IMPLEMENTATION_PLAN.md`.

## 2026-12-07 — T05 prayer-gap inventory

T05 regenerated the prayer-gap inventory in `docs/gaps.md` from the committed JSON with `npx tsx scripts/report-gaps.mts` (117 unique unmarked forms, 129 occurrences). The next task is T06. S17's GATE stays the developer's merge of G-Checks and is not ticked in this task. G-Tests is the developer's merge of the T04 unit and is not ticked in `IMPLEMENTATION_PLAN.md`.

## 2026-12-07 — T06 grammar lessons

T06 added the Level 2 grammar list at `/lessons` and stepped pages from the committed grammar points. The next task is T07. S17's GATE stays the developer's merge of G-Checks and is not ticked. G-Tests is the developer's merge of the T04 unit and is not ticked. G-Lessons is T07 and is not ticked.

## 2026-12-10 — T07 pronunciation lessons

T07 added `/lessons/pronunciation` from the committed pronunciation file. The next task is T08. S17's GATE stays the developer's merge of G-Checks and is not ticked. G-Tests stays the developer's merge of the T04 unit and is not ticked. G-Lessons is this unit's merge and is not ticked.

## 2026-12-10 — T08 teaching-set part of speech

T08 copied `partOfSpeech` onto the teaching lexicon rows whose matching headwords share one `mapPos` result. 72 copied this run + 2 already noun = 74 with the field; 47 without; 74 + 47 = 121. The S14 teaching-set checkbox stays open. The next task is T09. S17's GATE stays the developer's merge of G-Checks and is not ticked. G-Tests stays the developer's merge of the T04 unit and is not ticked. G-Lessons is the T07 unit's merge and is not ticked.

## 2026-12-12 — T09 artwork schema

T09 added `ai-generated` to `Artwork.license`. Provenance is required only for that licence. The `Schema:` checkbox is ticked. `ran` was not edited. The S14 teaching-set checkbox stays open. 72 copied this run + 2 already noun = 74 with the field; 47 without; 74 + 47 = 121. The next task is T10. S17's GATE stays the developer's merge of G-Checks and is not ticked. G-Tests stays the developer's merge of the T04 unit and is not ticked. G-Lessons is the T07 unit's merge and is not ticked.

## 2026-12-12 — T10 letter-page word art

A letter page shows a picture on an example card only when that shown set's concrete nouns are complete; otherwise the card stays as it is. No image file was added. `ran` is not shown. `Scope:` and `One prompt` are not ticked. `800×800` and `Validator` are ticked. The `Schema:` checkbox stays ticked. 72 copied this run + 2 already noun = 74 with the field; 47 without; 74 + 47 = 121. The next task is T11. S17's GATE stays the developer's merge of G-Checks and is not ticked. G-Tests stays the developer's merge of the T04 unit and is not ticked. G-Lessons is the T07 unit's merge and is not ticked. G-Art is this unit's merge and is not ticked.

## 2026-12-12 — T11 synced prayer audio

A prayer page plays its full recording only when that local file is on disk and every line has a start and an end; otherwise the page stays as it is. No audio file was added. `khen-efran` is not played. Both mp3s are still absent. `One prayer end to end` and `Recordings over` are not ticked. `Active line` and `Works with the audio muted` are ticked. `Active line` is ticked because `timeupdate` marks the line. 72 copied this run + 2 already noun = 74 with the field; 47 without; 74 + 47 = 121. `Scope:` and `One prompt` are not ticked. `800×800`, `Validator`, and `Schema:` stay ticked. The next task is T12. S17's GATE stays the developer's merge of G-Checks and is not ticked. G-Tests stays the developer's merge of the T04 unit and is not ticked. G-Lessons is the T07 unit's merge and is not ticked. G-Art stays the developer's merge of the T10 unit and is not ticked. G-Prayer-Audio is this unit's merge and is not ticked.

## 2026-12-12 — T12 production readiness

Every route sends `Strict-Transport-Security: max-age=31536000`, and `X-Powered-By` is not sent. No feature was added. There is no T13. G-Readiness is not ticked. T12 is done. The next action is the developer's merge of G-Readiness. S17's GATE stays the developer's merge of G-Checks and is not ticked. G-Tests stays the developer's merge of the T04 unit and is not ticked. G-Lessons is the T07 unit's merge and is not ticked. G-Art stays the developer's merge of the T10 unit and is not ticked. G-Prayer-Audio is this unit's merge and is not ticked.
