# Usage

Every agent run of this project, totalled from the records in `docs/usage/`: one line per run, written by the runner
(`scripts/devos/usage.mjs`). Never edit those records by hand.

- **Tokens** are as each tool reported them. Cache read and cache write are kept apart from input.
- **Cost** is the tool's own figure where it gives one (Claude Code). Otherwise it is the tokens priced by
  `devos/prices.json`, which you fill in: US dollars per million tokens, per model. DEV_OS never looks prices up.
  "—" means no price is set.
- **Not in these totals:** runs that leave nothing in the repository. They are the gate doctor's and the
  supervisor's second opinions, and a change request answered without a plan. Each shows its usage on its own run
  page or comment.

Runs: 22 · Not reported: 1 · Last run: 2026-12-07T15:28:10.544Z

## Total

| Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|
| 22 | 5,299,933 | 1,224,693 | 110,601,984 | 0 | — |

## By model

| Tool | Model | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|---|
| cursor | grok-4.7-xhigh | 21 | 5,236,453 | 1,220,186 | 109,845,248 | 0 | — |
| cursor | grok-4.7-low | 1 | 63,480 | 4,507 | 756,736 | 0 | — |

## By stage

| Stage | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|
| intake | 1 | 827,506 | 118,881 | 9,572,224 | 0 | — |
| builder | 13 | 2,499,962 | 746,279 | 77,071,104 | 0 | — |
| reviewer | 8 | 1,972,465 | 359,533 | 23,958,656 | 0 | — |

## By task

| Task | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|
| intake-14 | 1 | 827,506 | 118,881 | 9,572,224 | 0 | — |
| T01 | 3 | 794,435 | 176,165 | 12,481,408 | 0 | — |
| T02 | 2 | 282,217 | 81,536 | 4,291,072 | 0 | — |
| T03 | 2 | 574,971 | 114,131 | 7,551,872 | 0 | — |
| T04 | 3 | 761,205 | 117,092 | 10,991,744 | 0 | — |
| T05 | 2 | 226,359 | 58,552 | 5,102,976 | 0 | — |
| T06 | 9 | 1,833,240 | 558,336 | 60,610,688 | 0 | — |
