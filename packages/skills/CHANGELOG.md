# Changelog

## 0.14.4 - 2027-01-02

### Changed

- Release with updated workspace dependencies.

## 0.14.3 - 2027-01-02

### Changed

- Release with updated workspace dependencies.

## 0.14.2 - 2027-01-02

### Changed

- The steps for a broken app no longer expect a worker.

## 0.14.1 - 2027-01-01

### Changed

- Publish internal changes that other packages of this release build on.

## 0.14.0 - 2027-01-01

### Added

- Add the `write-repo-docs` skill: what belongs in a README, a CLAUDE.md, a rule or a skill, where it goes, and what to leave out. Select it in `shivaedevSkills` and run `shivaedev-skills sync`.

### Changed

- The `story-testing` skill is shorter. What only repeated the guides of `test-story`, `test-kits` and `test-sql` now stands in those alone.

## 0.13.0 - 2027-01-01

### Added

- Three skills for the agent of an app. `build-an-app` turns a wish in somebody's own words into modules and screens, `design-a-screen` says what comes first and which control does which job, and `look-into-production` says where to look when the running app misbehaves. New apps have them. In an older app, `create-app update` adds them, or name them in `shivaedevSkills` and run `pnpm skills:sync`.

## 0.12.5 - 2026-12-31

### Changed

- The story-testing skill sends stories about two people at once to `everyOrder`.

## 0.12.4 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.12.3 - 2026-12-26

### Changed

- The `story-testing` skill says that a new promise gets a short story of its own, and that an existing one grows only when the person does both in one go. It also says to read text with `text(target)`, which keeps blocks on their own lines.

## 0.12.2 - 2026-12-25

### Changed

- The `visual-pages` skill lists its checks once, and it works with whatever guides and tools the host has instead of naming ones that a session may lack.

## 0.12.1 - 2026-12-25

### Changed

- `worth-it` says how to keep a privacy page simple: one short line per outside service, and no list of cases.

## 0.12.0 - 2026-12-23

### Added

- The `visual-pages` skill asks what the page judges and which objections come first, and it has a fresh reader name the answer from a screenshot before the page counts as done.
- The `visual-pages` skill says how to fit a replay or simulator on one desktop screen, how to stretch a busy stretch of a replay, and which code mistakes break figures.

### Changed

- A decision page leads with the recommendation, gives it most of the space and shows today beside the change on the same data.

## 0.11.1 - 2026-12-23

### Changed

- `worth-it` also helps with the message of a failure: the owner reads the cause and the repair, and the person who can do nothing about it gets the app's ordinary failure.

## 0.11.0 - 2026-12-23

### Added

- The `worth-it` skill helps an agent decide whether a guard, a retry, an option or a test is needed at all, before it builds one or asks for one in a review. Add `"worth-it"` to `shivaedevSkills` in your `package.json` and run `shivaedev-skills sync`.

### Changed

- The story-testing skill leaves the weighing of rare failures, strangers' input and review requests to `worth-it`.
- The story-testing skill lists what Platform's own stories prove, so an app no longer repeats them and tells one short story for each part it connects.
- The story-testing skill keeps the rules for a kit and links to test-story's guide for the helpers, so the list of helpers no longer stands in two places.

## 0.10.10 - 2026-12-22

### Changed

- The story-testing skill says when the stories of a spec file share one host and one database.
- The race that `story-testing` shows is the current story of `@shivaedev/sql`.

## 0.10.9 - 2026-12-22

### Changed

- The helpers that `story-testing` names link to the new pages of `test-story`.

## 0.10.8 - 2026-12-22

### Changed

- The story-testing skill names `layerLiveMemoryProtocol` as the fake host that confirms commands on live queries.

## 0.10.7 - 2026-12-22

### Changed

- The `story-testing` skill says whose input a story has to doubt: a stranger's, but not the answer of a service you chose, and not somebody who already owns what the story protects.
- A row in a table needs a person like any other case, a story in another package counts when it runs the same code, and a calculation without an engine gets a unit test.
- It says how to find the cause of a story that fails only sometimes, and to improve a kit before moving a claim into a real browser.

### Fixed

- After a merge conflict in `.shivaedev-skills.json`, doing what the error says is enough: delete the manifest and the shared folders beside it, then sync. The Claude links that this leaves behind no longer stop the next sync.

## 0.10.6 - 2026-12-22

### Changed

- The story-testing skill is shorter and starts with which stories to write: before adding a test, guard, limit or retry, or asking for one in a review, name the person and the ordinary action that meets it, and leave it out when there is none. It no longer asks for likelihood and severity scores or a list of skipped cases in the pull request.
- The story-testing skill shows how to tell each claim once, with stories to copy and a loop folded into one story. What goes where in a kit and which helper does which job moved to `kits.md` beside it.

## 0.10.5 - 2026-12-22

### Changed

- A failure of `shivaedev-skills` ends with the message of each cause. A file that it cannot read is reported on stderr with a plain message, not logged on stdout.

## 0.10.4 - 2026-12-15

### Changed

- the story-testing skill says that `settle()` waits for a resume.

## 0.10.3 - 2026-12-09

### Changed

- The story-testing skill says that a kit waits for a log line with `logRecorder`'s `untilLogged`, never with a logger of its own.
- The story-testing skill names each element the same way in every verb: a native form control by its label, everything else by role and accessible name, and forbids looking up a label's id or a field's type in the kit.

## 0.10.2 - 2026-12-08

### Changed

- The story-testing skill passes `connectionActivity`'s `sync` to the same `screenDriver` and forbids capturing the session's registry in the kit.

## 0.10.1 - 2026-12-08

### Changed

- the story-testing skill no longer names `eventually` among the forbidden waits; real sleeps, wall-clock polling, `Date.now()`, real timers and fake timers stay forbidden.

## 0.10.0 - 2026-12-08

### Breaking

- the package no longer ships `templates/sync-skills.yml`. A repository runs `shivaedev-skills check` in CI and commits `shivaedev-skills sync` locally; one that copied the template deletes `.github/workflows/sync-skills.yml`.

## 0.9.11 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.9.10 - 2026-12-07

### Changed

- The story-testing skill names `connectionActivity` as the way a `SessionApp` screen kit settles on command reflection.
- The story-testing skill names `receiver.flushHost` as the wait for telemetry a running application host exports.

## 0.9.9 - 2026-12-07

### Changed

- The story-testing skill names `navigatedAway` as the wait for a page departure made outside React.

## 0.9.8 - 2026-12-07

### Changed

- The story-testing skill's example asserts with `toStrictEqual`, matching Quality's `useExpectToStrictEqual`.

## 0.9.7 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.9.6 - 2026-11-21

### Changed

- The story-testing skill says that a verb that refreshes or retries a loaded query settles on `activityScreenSignal(activity, isClientIdle)`, because the default check does not wait for that refresh.

## 0.9.5 - 2026-11-21

### Changed

- the story-testing skill names `@shivaedev/test-story/server/outcomeMatchers.ts`, the module's new path.

## 0.9.4 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.9.3 - 2026-11-18

### Changed

- The story-testing skill says that `settle()` waits until the story's own commands are reflected, and that a kit waits for someone else's write with the driver's `sync()`. It no longer mentions `withLiveAnswer`.

## 0.9.2 - 2026-11-18

### Changed

- The story-testing skill says that the story's clock stands still until the kit advances it, so records written one after another carry the same timestamp and an ordering by that timestamp alone is arbitrary. A story whose claim depends on their order advances the clock in a kit verb between the writes, and the query ends its ordering with a unique tie-break column.

## 0.9.1 - 2026-11-11

### Changed

- The story-testing skill tells kits to wrap an action in `withLiveAnswer` when its result reaches the screen only through a live query, and no longer recommends `nextLiveHint()`.

## 0.9.0 - 2026-11-10

### Breaking

- `skillPaths` in `@shivaedev/skills/layout.ts` is now an Effect that reads `Path.Path` from the environment. Change `skillPaths(path, repo, name)` to `yield* skillPaths(repo, name)`.

## 0.8.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.8.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.7.2 - 2026-11-05

### Fixed

- Story-testing guidance points to the controlled clock and states which real-time waits are forbidden.

## 0.7.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.7.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.6.5 - 2026-11-04

### Fixed

- Clarify that story traits may directly establish named scenario givens while the behaviour under test runs through public boundaries. Require stories to drive the kit's clock and any outside engine's time instead of waiting on real time, with examples of stored-row setup and clock advancement.

## 0.6.4 - 2026-11-03

### Changed

- The story-testing skill permits repository fakes only at `adapters/` boundaries and requires deleting tests whose failures need internal fakes.

## 0.6.3 - 2026-11-02

### Changed

- Clarify story completion, PostgreSQL catalog waits, named fake preconditions, owned sign-in policies and persistence, refusal and visual evidence, harness composition, domain translation, edge-case scoring and release evidence.

## 0.6.2 - 2026-11-02

### Fixed

- Allow a failed first sync or a failed sync of newly selected skills to be retried after the copy failure is resolved, while preserving repository-owned skills.
- Refuse sync before changing files when `.agents/skills` and `.claude/skills` resolve to the same directory.

## 0.6.1 - 2026-11-01

### Fixed

- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

## 0.6.0 - 2026-10-31

### Added

- `test-story` exports `lessThan`, `atMost`, `greaterThan` and `atLeast` from `server/adapters/outcomeMatchers.ts` for numeric bounds, including in nested expected values. Failure diffs show the bound and received value.

### Changed

- The shared story-testing skill teaches ordered lazy outcomes, nested partial expectations and numeric bounds. Quality’s grouped-outcomes diagnostic recommends the ordered callback form.

### Breaking

- `test-story` outcomes now takes an ordered list of `[label, () => readout(), expected]` rows. Migrate each `label: [readout(), expected]` object entry to a tuple and wrap its readout in a callback. Keep labels natural and put rows in their intended run order. Readouts are built only when their row starts. Expected objects match partially at every depth with native `toMatchObject` semantics; arrays retain length and order. Use a plain `expect(...).toEqual(...)` when exact object equality is required.

## 0.5.1 - 2026-10-30

### Fixed

- Report unreadable skill copies and ownership paths as filesystem failures; only `NotFound` means missing. Preserve read and decode failures as non-enumerable causes in `SkillsError` and include their details in manifest error messages.

## 0.5.0 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.
- The `story-testing` skill covers how a story reads: one name per actor, actions that name their change, a proven before state, domain outcomes, a separated action, a true title, `outcomes` for several checks, explained setup, one behaviour per story, stories only for plausible regressions, and settling on events. It now applies to package stories as well as app stories.
- Generated apps record the starter's existing findings for the new story rules in their baseline.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

### Breaking

- Specs get new findings from three story rules. `tests/domain-outcomes` reports Effect `Exit`, `Cause` and `Result` uses, `_tag` reads and `"Success"` or `"Failure"` tagged literals: return the outcome in the domain's words from a kit verb or readout. `tests/grouped-outcomes` reports consecutive `expect(yield* …)` checks: write them as rows of one `outcomes` call from `@shivaedev/test-story/server/outcomes.ts`. `tests/wait-on-events` reports sleeps, timers, `eventually`, Vitest fake timers and `TestClock` adjustments: settle on the engine's own signal, and advance the clock in a kit verb named for the time that passes. Record existing findings with `quality baseline write --rule tests/domain-outcomes --rule tests/grouped-outcomes --rule tests/wait-on-events`.

## 0.4.0 - 2026-10-28

### Added

- Ship the `visual-pages` skill, a design language for claude.ai Artifacts and other HTML pages that puts the answer in figures a reader takes in at a glance.

## 0.3.1 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.3.0 - 2026-10-18

### Added

- Ship the `story-testing` skill through the existing selection, sync and check path to guide Platform application stories and test kits.

## 0.2.0 - 2026-10-13

### Changed

- Explain the package as both ShivaeDev's shared skill collection and a practical update path for committed repository files. Clarify cloud portability, Claude compatibility links and the host-discovery boundary.
- Give the package a human-first README, agent guidance, north star and roadmap, and publish `docs/` alongside the README.
- Build package JavaScript, declarations and source maps with TypeScript 7.

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/platform-node` and `@effect/platform-node-shared` 4.0.4 alongside it.

## 0.1.0 - 2026-10-06

### Added

- Add the `pr-description` skill: the title and body format for pull requests, with Why, How, and optional Decisions and Callouts.
- Add the `shivaedev-skills sync` command. It copies the skills a repository lists in the `shivaedevSkills` field of its `package.json` into `.agents/skills/<name>/`, links each from `.claude/skills/<name>`, and records the package version and a hash of each copy in `.agents/skills/.shivaedev-skills.json`. It removes skills that are no longer selected, never changes a folder the manifest does not list, and refuses to overwrite one.
- Add the `shivaedev-skills check` command. It exits with code 1 and says to run `sync` when the manifest is missing or names another package version, a copy was changed by hand, or the selection and the manifest differ.
- Add `templates/sync-skills.yml`, an opt-in GitHub Actions workflow that runs `check` on same-repository pull requests and, when it fails, syncs, commits and pushes the result.
