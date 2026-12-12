# Phases — learn-coptic

The open work, in the order the developer needs it. What exists today is the baseline (`docs/SCOPE.md`
§Baseline) and is never planned again. Each S-step of `IMPLEMENTATION_PLAN.md` that is still open maps to the rows
named in `docs/SCOPE.md` §2 (OD-06). A row with a Gate ends a unit: its tasks reach `main` only by the developer's
merge of that unit's acceptance pull request.

| Phase | Name | What the developer can use when it ends |
|---|---|---|
| P01 | Checks and tests | DEV_OS's checks run on every task; the logic that had no tests has them; one browser test walks the core flow |
| P02 | Lessons | `docs/gaps.md` is current; Level 2 grammar lessons and the pronunciation lessons are on screen (S15) |
| P03 | Word art | Teaching-set concrete nouns are tagged and the site can show their art, a whole theme at a time (S14) |
| P04 | Prayer audio | One prayer plays with its lines highlighted in time (S13c) |
| P05 | Readiness | The live pages pass the production-readiness checks |

| Task | Phase | Station | Name | Risk | Gate | Done | Verdict |
|---|---|---|---|---|---|---|---|
| T01 | P01 | J4 | DEV_OS checks run on the code as it is | 3 | G-Checks | [x] | PASS a1 — docs/reviews/T01-a1.md |
| T02 | P01 | J4 | Unit tests: Leitner boxes, Coptic text normalising and search | 2 | — | [x] | PASS a1 — docs/reviews/T02-a1.md |
| T03 | P01 | J4 | Unit tests: prayer tokenizer, affix peel and Arabic highlighting | 2 | — | [x] | PASS a1 — docs/reviews/T03-a1.md |
| T04 | P01 | J4 | Browser evidence tools and one end-to-end test of the core flow | 2 | G-Tests | [x] | PASS a1 — docs/reviews/T04-a1.md |
| T05 | P02 | J8 | Refresh the prayer-gap inventory in docs/gaps.md | 1 | — | [x] | PASS a1 — docs/reviews/T05-a1.md |
| T06 | P02 | J8 | Grammar lessons: Level 2 lesson list and stepped lesson pages | 2 | — | [x] | PASS a4 — docs/reviews/T06-a4.md |
| T07 | P02 | J8 | Pronunciation lessons from pronunciation.json | 2 | G-Lessons | [x] | PASS a2 — docs/reviews/T07-a2.md |
| T08 | P03 | J7 | Tag partOfSpeech on the 121 teaching-set lexicon rows | 3 | — | [x] | PASS a2 — docs/reviews/T08-a2.md |
| T09 | P03 | J4 | Artwork schema: ai-generated licence and provenance | 3 | — | [x] | PASS a1 — docs/reviews/T09-a1.md |
| T10 | P03 | J8 | Word art on teaching-set cards, shown a whole theme at a time | 2 | G-Art | [x] | PASS a1 — docs/reviews/T10-a1.md |
| T11 | P04 | J8 | Synced prayer audio for one prayer | 3 | G-Prayer-Audio | [x] | PASS a1 — docs/reviews/T11-a1.md |
| T12 | P05 | J9 | Production readiness of the live pages (launch task) | 3 | G-Readiness | [x] | PASS a1 — docs/reviews/T12-a1.md |

## Notes on the rows

- **T01** stays the first open row. Its cells are unchanged. Fence version 2 carries out OD-34 (npm checks, within-major dependency moves, no `pnpm-lock.yaml`). No new row was added: `guard:phases` requires task ids to ascend, so a later id cannot be placed ahead of T01, and T01 cannot pass until this work lands.
- **T02–T04** are the tests the developer asked for. T04 also adds `@playwright/test` and `@axe-core/playwright`,
  the tools of the runner's UI evidence (`docs/method/DESIGN_METHOD.md` §4); every later screen task needs them.
- **T08** changes `src/data/json/words.json` (domain content): it stops at the developer's gate (OD-07), and no tag
  is guessed.
- **T09** is a schema change (`src/data/schema/index.ts`): risk 3 and the developer's gate.
- **T10** needs a complete themed batch of images with their licence to show anything; until one exists the cards
  stay as they are (`docs/OPEN_QUESTIONS.md`).
- **T11** needs one prayer recording whose reciter gave written consent; it changes `prayers.json` timings
  (domain content) and stays in `public/` only while the file is under about two minutes (ADR-016, OD-25).
- **T12** is the launch task of PR-88 for a site that is already live: it adds no feature.
- Not rows: S10b word audio (optional, no date) and the human decisions listed in `docs/SCOPE.md` §3.

## Phase outlines

- **T01 — DEV_OS checks run on the code as it is (fence version 2, OD-34).** The row is unchanged. Two stages, gate G-Checks. Stage 1 is one coupled change: `npm audit fix` with no `--force` and no new major, the `guards`, `typecheck` and `test` scripts, one architecture test, lint ignores for the method folders, and the product lint fixes (`react-hooks/set-state-in-effect` and whatever else `npm run lint` reports). They cannot be separate tasks: a `package.json` edit fails `guard:deps` while a high or critical advisory remains, and the check suite fails while a script is missing or lint fails. On 2026-12-01 `npm audit --json` found no advisory whose only fix is a new major (critical 3, high 10, moderate 14, low 0). Stage 1 leaves `npm run typecheck`, `npm run lint`, `npm run test` and `npm run build` green, and the probe of `/`, `/alphabet`, `/letter/alpha`, `/quiz` and `/prayers` exits 0 with `dir="rtl"` on the indented line under `/`. Storage keys stay `learn-coptic:theme`, `learn-coptic:coptic-font` and `learn-coptic:leitner`. Stage 2 updates `docs/STACK.md`, `docs/SECURITY_MODEL.md`, `docs/DEVOS_FIT.md`, `docs/OPEN_QUESTIONS.md` and the PR-01 cell of `docs/method/PRECEDENTS.md`, then the journals, and runs `node scripts/devos/run-checks.mjs --strict`. No `pnpm-lock.yaml`. Builder `cursor-grok-4-7-xhigh`, effort xhigh, fast no. Layers: frontend, testing, ops, security. Topics: ci, dependencies.
