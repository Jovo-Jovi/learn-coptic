# Issue #14 — DEV_OS checks run with npm

## What was asked

Replace T01. DEV_OS 1.14.0 runs the project's package manager, npm. Do not add `pnpm-lock.yaml`. Keep `package-lock.json` only. Make the checks (guards, typecheck, lint, test, build) run on the code as it is with npm. Update OD-05, `stack.commands` in `devos/project.json`, and every rule that still says pnpm for DEV_OS's checks.

The closed, unmerged pull request #10 (commit `3263199`) had the three scripts, `eslint.config.mjs` and `tests/architecture.test.ts`. Reuse that work without its `pnpm-lock.yaml`. `main`'s ci (run 46625258229) installs with `npm ci` and the build passes. `package.json` has no `guards`, `typecheck` or `test` script, and lint fails (the request names `react-hooks/set-state-in-effect`, for example in `src/components/QuizSession.tsx` and `src/components/ThemeToggle.tsx`).

The developer's answer on the issue: plan the upgrades. First, `npm audit fix` inside current majors, with no `--force`, then prove the build, `npm run validate` and the site. Then the task that replaces T01 (the scripts, and lint passing), npm only. An advisory with no fix except a major upgrade is not waived: list it, with the package and the version that fixes it.

Done, as the issue states it: `main`'s ci is green with `npm ci`, the new task's pull request passes review, and there is no `pnpm-lock.yaml`.

## What I decided

**OD-34** amends OD-05 and OD-08 §1 and §3. The checks install with `npm ci` and run with npm. One lockfile. The Vercel command overrides in OD-05 §3 are not required. S17 stays as OD-06 §3 wrote it: the developer's merge of G-Checks records it, and T01's journal says so. This OD does not amend OD-06.

**No new task row.** `scripts/guards/phases.mjs` rejects a task id that does not ascend, so T13 cannot be placed ahead of T01. `nextOpenTask` runs the first open row, which is T01, and the check suite fails until the scripts exist and lint passes. A row appended after T12 could not run until T01 had already passed. The request is therefore T01's fence, reissued as version 2. The row's cells stay "DEV_OS checks run on the code as it is", risk 3, gate G-Checks.

The two parts of the request are one fence because they cannot merge separately. `scripts/devos/run-checks.mjs` marks a missing `guards`, `typecheck` or `test` script as a failed required check, and `npm run lint` already fails. `scripts/guards/deps.mjs` audits whenever `package.json` or the lockfile changes, and it fails while a high or critical vulnerability remains (PR-113). A change that only edited the scripts would fail that guard. A change that only applied the advisory fix would still fail lint and the missing scripts.

**Advisory census, 2026-12-01**, command `npm audit --json` on the current lockfile. Metadata: critical 3, high 10, moderate 14, low 0, total 27. Advisories with `fixAvailable` false: none. Advisories with `fixAvailable.isSemVerMajor` true: none. The direct package `next`, pinned `16.3.3`, had a same-major fix version `16.4.6`. OD-34 waives none of these. If a high or critical advisory needs a new major when T01 runs, the fence stops and lists it.

`stack.package_manager` in `devos/project.json` is already `npm`. For a Node toolchain, `run-checks.mjs` runs `npm run <script>` and does not execute `stack.commands` (those four strings still say pnpm). Commit `3263199` is not in this clone (`git cat-file -t 3263199` failed). The fence specifies the scripts and the test instead of replaying an unseen diff.

The fence may edit the components named in the boundary zones, and it may edit a lint finding in `QuizSession`, `MeaningPractice` or `PrayerReader` without adding a storage call or a form control. It adds no key. The `devos:boundary` line is unchanged.

## What I left out, and why

- **A new row T13, ahead of T01 or after T12.** Ahead of T01, `guard:phases` fails (`ids must ascend`) and every later check suite fails with it. After T12, the cycle still builds T01 first, and T01 cannot pass until this work is in its fence.
- **A second task for the advisory fix.** It cannot merge before the scripts exist and lint passes, and the script edit cannot merge before the high and critical vulnerabilities are gone. The two requests are the two concerns of T01's stage 1.
- **`devos/project.json` `stack.commands`.** A product task cannot change `devos/**` (PR-28). A method task would run before T01 and stop at its own gate, to rewrite four strings the Node check runner does not execute. OD-34 records that the commands the checks run are npm's.
- **`CLAUDE.md`, `.claude/settings.json`, `.cursor/cli.json`, `.cursor/hooks/shell-policy.mjs`, `.cursor/skills/devos-execute-fence/SKILL.md`.** The product builder may not change them. The sentences in `CLAUDE.md` that still name pnpm for the checks are superseded by OD-34. `.cursor/rules/40-environment.mdc` already follows `stack.package_manager`.
- **Historical precedent rows PR-16, PR-48, PR-85 and PR-88.** They record how the engine used to run. T01 edits only the PR-01 cell, which is this project's environment profile. `docs/method/AUTOMATION.md` stays as it is (PR-30: a product task does not edit it).
- **Rewriting T01's row.** A plan may add rows and may not change one. The fence is version 2; the row stays as adopted.
- **A waiver, a major upgrade, domain content, headers, the service worker, a new storage key.** Not asked, and OD-34 does not decide them.
