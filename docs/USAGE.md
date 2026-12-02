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

Runs: 11 · Not reported: 1 · Last run: 2026-12-02T14:38:51.526Z

## Total

| Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|
| 11 | 3,240,334 | 607,805 | 44,888,320 | 0 | — |

## By model

| Tool | Model | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|---|
| cursor | grok-4.7-xhigh | 11 | 3,240,334 | 607,805 | 44,888,320 | 0 | — |

## By stage

| Stage | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|
| intake | 1 | 827,506 | 118,881 | 9,572,224 | 0 | — |
| builder | 6 | 1,198,829 | 343,135 | 25,716,736 | 0 | — |
| reviewer | 4 | 1,213,999 | 145,789 | 9,599,360 | 0 | — |

## By task

| Task | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|
| intake-14 | 1 | 827,506 | 118,881 | 9,572,224 | 0 | — |
| T01 | 3 | 794,435 | 176,165 | 12,481,408 | 0 | — |
| T02 | 2 | 282,217 | 81,536 | 4,291,072 | 0 | — |
| T03 | 2 | 574,971 | 114,131 | 7,551,872 | 0 | — |
| T04 | 3 | 761,205 | 117,092 | 10,991,744 | 0 | — |
