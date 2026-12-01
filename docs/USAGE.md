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

Runs: 4 · Not reported: 0 · Last run: 2026-12-01T16:57:50.042Z

## Total

| Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|
| 4 | 1,621,941 | 295,046 | 22,053,632 | 0 | — |

## By model

| Tool | Model | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|---|
| cursor | grok-4.7-xhigh | 4 | 1,621,941 | 295,046 | 22,053,632 | 0 | — |

## By stage

| Stage | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|
| intake | 1 | 827,506 | 118,881 | 9,572,224 | 0 | — |
| builder | 2 | 335,843 | 117,165 | 9,354,496 | 0 | — |
| reviewer | 1 | 458,592 | 59,000 | 3,126,912 | 0 | — |

## By task

| Task | Runs | Input | Output | Cache read | Cache write | Cost (USD) |
|---|---|---|---|---|---|---|
| intake-14 | 1 | 827,506 | 118,881 | 9,572,224 | 0 | — |
| T01 | 3 | 794,435 | 176,165 | 12,481,408 | 0 | — |
