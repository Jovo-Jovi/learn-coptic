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

Runs: 33 · Not reported: 1 · Last run: 2026-12-10T15:33:48.906Z

## Total

| Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|
| 33 | 7,659,185 | 1,843,244 | 167,061,632 | 0 | — |

## By model

| Tool | Model | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|---|
| cursor | grok-4.7-xhigh | 32 | 7,595,705 | 1,838,737 | 166,304,896 | 0 | — |
| cursor | grok-4.7-low | 1 | 63,480 | 4,507 | 756,736 | 0 | — |

## By stage

| Stage | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|
| intake | 1 | 827,506 | 118,881 | 9,572,224 | 0 | — |
| revise | 1 | 195,710 | 73,280 | 7,426,816 | 0 | — |
| builder | 19 | 4,085,496 | 1,127,820 | 111,788,416 | 0 | — |
| reviewer | 12 | 2,550,473 | 523,263 | 38,274,176 | 0 | — |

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
| T07 | 7 | 1,574,863 | 373,173 | 37,691,264 | 0 | — |
| T08 | 4 | 784,389 | 245,378 | 18,768,384 | 0 | — |
