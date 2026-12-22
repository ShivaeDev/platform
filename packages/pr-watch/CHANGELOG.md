# Changelog

## 0.14.5 - 2026-12-22

### Changed

- Update `@shivaedev/errors` from 0.22.1 to 0.23.0.
- Update `@shivaedev/github` from 0.29.0 to 0.30.0.
- Update `@shivaedev/http` from 0.20.0 to 0.21.0.
- Update `@shivaedev/service` from 0.10.1 to 0.10.2.

## 0.14.4 - 2026-12-22

### Changed

- Update `@shivaedev/github` from 0.28.2 to 0.29.0.
- Update `@shivaedev/http` from 0.19.0 to 0.20.0.

## 0.14.3 - 2026-12-22

### Changed

- Update `@shivaedev/github` from 0.28.1 to 0.28.2.
- Update `@shivaedev/http` from 0.18.1 to 0.19.0.

## 0.14.2 - 2026-12-22

### Changed

- Update `@shivaedev/github` from 0.28.0 to 0.28.1.

## 0.14.1 - 2026-12-22

### Changed

- Update `@shivaedev/errors` from 0.22.0 to 0.22.1.
- Update `@shivaedev/github` from 0.27.1 to 0.28.0.
- Update `@shivaedev/http` from 0.18.0 to 0.18.1.
- Update `@shivaedev/script` from 0.4.0 to 0.4.1.
- Update `@shivaedev/service` from 0.10.0 to 0.10.1.

## 0.14.0 - 2026-12-22

### Changed

- A failure of `pr-watch` begins with `pr-watch: `.

### Breaking

- `program.ts` exports `watchArguments` and `runWatch` in place of `watchCommand`, and `waitCommand.ts` exports `waitArguments` and `runWait` in place of `waitCommand`. Build the command with `Command.make(name, watchArguments, (input) => runWatch(input, emit, diagnostic))`.

## 0.13.26 - 2026-12-21

### Changed

- Update `@shivaedev/github` from 0.27.0 to 0.27.1.
- Update `@shivaedev/http` from 0.17.0 to 0.18.0.

## 0.13.25 - 2026-12-21

### Changed

- Update `@shivaedev/github` from 0.26.3 to 0.27.0.

## 0.13.24 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.
- Update `@shivaedev/github` from 0.26.2 to 0.26.3.
- Update `@shivaedev/http` from 0.16.3 to 0.17.0.

## 0.13.23 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/github` from 0.26.1 to 0.26.2.
- Update `@shivaedev/http` from 0.16.2 to 0.16.3.

## 0.13.22 - 2026-12-09

### Changed

- retries during a GitHub outage wait on `backoff` from the poll interval up to five minutes, so each wait is jittered, at five minutes too.

## 0.13.21 - 2026-12-08

### Changed

- Update `@shivaedev/github` from 0.25.0 to 0.26.0.
- Update `@shivaedev/http` from 0.16.0 to 0.16.1.

## 0.13.20 - 2026-12-08

### Changed

- Update `@shivaedev/github` from 0.24.0 to 0.25.0.

## 0.13.19 - 2026-12-08

### Changed

- Update `@shivaedev/github` from 0.23.1 to 0.24.0.
- Update `@shivaedev/http` from 0.15.0 to 0.16.0.

## 0.13.18 - 2026-12-08

### Changed

- Update `@shivaedev/github` from 0.23.0 to 0.23.1.
- Update `@shivaedev/service` from 0.9.3 to 0.10.0.

## 0.13.17 - 2026-12-08

### Changed

- Update `@shivaedev/github` from 0.22.0 to 0.23.0.
- Update `@shivaedev/http` from 0.14.0 to 0.15.0.

## 0.13.16 - 2026-12-07

### Changed

- Update `@shivaedev/github` from 0.21.0 to 0.22.0.
- Update `@shivaedev/http` from 0.13.0 to 0.14.0.

## 0.13.15 - 2026-12-07

### Changed

- Update `@shivaedev/github` from 0.20.6 to 0.21.0.
- Update `@shivaedev/http` from 0.12.0 to 0.13.0.

## 0.13.14 - 2026-12-07

### Changed

- A GitHub request that never answers now reports `GitHub network error at <path>` from the GitHub client's own timeout, instead of `GitHub request timed out after 30 seconds` from pr-watch's timeout, which is removed.

## 0.13.13 - 2026-12-07

### Changed

- Update `@shivaedev/github` from 0.20.4 to 0.20.5.
- Update `@shivaedev/http` from 0.10.1 to 0.11.0.

## 0.13.12 - 2026-12-07

### Changed

- Update `@shivaedev/github` from 0.20.3 to 0.20.4.
- Update `@shivaedev/http` from 0.10.0 to 0.10.1.

## 0.13.11 - 2026-12-07

### Changed

- Update `@shivaedev/github` from 0.20.2 to 0.20.3.
- Update `@shivaedev/http` from 0.9.4 to 0.10.0.

## 0.13.10 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.13.9 - 2026-11-21

### Changed

- Update `@shivaedev/github` from 0.20.0 to 0.20.1.
- Update `@shivaedev/http` from 0.9.2 to 0.9.3.

## 0.13.8 - 2026-11-21

### Changed

- Update `@shivaedev/github` from 0.19.0 to 0.20.0.

## 0.13.7 - 2026-11-21

### Changed

- Update `@shivaedev/github` from 0.18.0 to 0.19.0.

## 0.13.6 - 2026-11-21

### Changed

- Update `@shivaedev/github` from 0.17.8 to 0.18.0.

## 0.13.5 - 2026-11-20

### Changed

- Update `@shivaedev/github` from 0.17.7 to 0.17.8.
- Update `@shivaedev/http` from 0.9.1 to 0.9.2.

## 0.13.4 - 2026-11-20

### Changed

- Update `@shivaedev/github` from 0.17.6 to 0.17.7.

## 0.13.3 - 2026-11-20

### Changed

- Update `@shivaedev/github` from 0.17.5 to 0.17.6.
- Update `@shivaedev/http` from 0.9.0 to 0.9.1.

## 0.13.2 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.13.1 - 2026-11-19

### Changed

- Update `@shivaedev/github` from 0.17.3 to 0.17.4.

## 0.13.0 - 2026-11-11

### Added

- `pr-watch wait --repo OWNER/REPO NUMBER` blocks until one pull request has a result (checks passed, a check failed, conflict, removed from the merge queue, merged or closed), prints it as one JSON line and exits with that result's code. It follows the PR through the merge queue, writes at most one progress line a minute to stderr, stops with exit code 7 after `--timeout SECONDS` and resumes from its state file on a second run. `waitFor` runs the same wait from code.
- Snapshots record the PR's mergeable state and, when a required check failed, the failing checks with their Actions run ids.

### Breaking

- `checkFailures` returns the failing checks instead of a boolean: an empty list when no required check failed, every failing check run and commit status when one did, and `undefined` while required flags are incomplete. Replace a `true` test with a non-empty list check.

## 0.12.5 - 2026-11-08

### Changed

- Update `@shivaedev/github` from 0.17.1 to 0.17.2.

## 0.12.4 - 2026-11-08

### Changed

- Update `@shivaedev/github` from 0.17.0 to 0.17.1.
- Update `@shivaedev/service` from 0.8.2 to 0.9.0.

## 0.12.3 - 2026-11-07

### Changed

- Update `@shivaedev/github` from 0.16.0 to 0.17.0.
- Update `@shivaedev/service` from 0.8.1 to 0.8.2.

## 0.12.2 - 2026-11-07

### Changed

- Update `@shivaedev/github` from 0.15.1 to 0.16.0.

## 0.12.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.12.0 - 2026-11-05

### Breaking

- Rename operation imports beneath `GitHub/`, `GitHubHttp/`, `StateFile/` and `Watcher/` to `github/`, `github-http/`, `state-file/` and `watcher/`, respectively.
- Import `Watcher`, `GitHub`, `GitHubHttp` and `StateFile` from `watcher/service.ts`, `github/service.ts`, `github-http/service.ts` and `state-file/service.ts` under `@shivaedev/pr-watch`, respectively, instead of the former root modules. Replace `watcher.poll(options, previous, emit, diagnostic)` with `poll(options, previous, emit, diagnostic)` imported from `@shivaedev/pr-watch/watcher/poll.ts`, and provide `watcherLayer` to that Effect. Callback failures and requirements remain typed. `watch` and `program` keep their existing signatures.
- Watcher no longer initializes dependency-capturing operations. Its `targets`, `observe` and `save` operations yield dependencies bound by its Layer; `watcherLayer` continues to provide the complete engine.
- Replace direct uses of `Watcher/initialize.ts` and `WatcherState` with `Watcher.layer`. The `observe` and `targets` modules export direct operations instead of Effects that construct functions; use `yield* Watcher` and call its corresponding methods. The `commit` module also exports a direct operation; callers composing rounds should use `poll`.

## 0.11.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.10.3 - 2026-11-05

### Changed

- Update `@shivaedev/github` from 0.13.0 to 0.13.1.
- Update `@shivaedev/http` from 0.6.1 to 0.7.0.

## 0.10.2 - 2026-11-04

### Changed

- Update `@shivaedev/github` from 0.12.1 to 0.13.0.

## 0.10.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.10.0 - 2026-11-04

### Breaking

- `optionsFor` returns a synchronous Effect `Result`. Use Result combinators for synchronous argument handling or wrap the return value with `Effect.fromResult` before yielding or entering an Effect pipeline.

## 0.9.0 - 2026-11-04

### Changed

- Queue confirmation and required-check reads use github's shared GraphQL transport and envelope decoding while preserving their existing diagnostics and the `GitHubHttp` adapter contract.

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.8.2 - 2026-11-04

### Changed

- Update `@shivaedev/github` from 0.11.1 to 0.11.2.
- Update `@shivaedev/service` from 0.6.1 to 0.6.2.

## 0.8.1 - 2026-11-03

### Changed

- Update `@shivaedev/github` from 0.11.0 to 0.11.1.

## 0.8.0 - 2026-11-03

### Added

- PR watch snapshots and events retain the observed head SHA so Fleet can distinguish actions on successive heads.
- Export discriminated `TransitionEvent`, `HealthEvent` and `WatchEvent` Schemas from `outputEvent.ts`, with `encodeJsonLine` for newline-terminated JSON output. Callback failures and service requirements remain visible in the engine's Effect types.

### Fixed

- Report an existing watched PR conflict before auto-merge or queue entry.
- Stop pagination before sending another request when a page reports exhausted quota, preserving the typed cooldown and leaving incomplete snapshots unsaved.

### Breaking

- Custom implementations of the GitHub snapshot service must include the observed head SHA in each returned snapshot's `head` field.
- `events`, `Watcher.poll`, `watch`, `program`, `watchCommand`, `Emit`, `health` and `makeOutput` now pass typed event values instead of JSON strings. Consumers should accept `WatchEvent` values, remove JSON parsing, and use `encodeJsonLine` at output boundaries. `health` takes a discriminated fields object containing `event` instead of a kind and arbitrary fields.

## 0.7.1 - 2026-11-02

### Changed

- Update `@shivaedev/github` from 0.9.0 to 0.10.0.

## 0.7.0 - 2026-11-02

### Fixed

- Fleet reconciles tracked PRs that merged or closed while its watcher was stopped and continues watching open PRs after restart.
- Failed Fleet queue confirmations preserve the previous snapshot and defer transitions until GitHub confirms the observation.
- Keep observations pending when required-check metadata omits a failed check or status, or lacks a cursor for remaining pages, instead of saving a snapshot with no failing required checks. Preserve known required failures and resume observations when metadata is complete.
- Allow shutdown to interrupt pending transition output callbacks without saving the undelivered snapshot, so the transition remains available on restart.
- Preserve stop emission errors as typed failures, including when polling fails.

### Breaking

- The PR watcher `GitHub` service’s `confirmQueue` method now returns `Snapshot | undefined`. Direct callers must treat `undefined` as an unconfirmed observation and retain the last successful snapshot without emitting transitions. Custom adapters can return `undefined` to defer confirmation.
- `checkFailures` can return `undefined` when required-check metadata is incomplete. Direct callers must treat `undefined` as pending and retain their last observation until metadata is complete; `true` still means a required failure and `false` means no required failures were observed with sufficient metadata.

## 0.6.6 - 2026-11-01

### Fixed

- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

## 0.6.5 - 2026-11-01

### Changed

- Update `@shivaedev/github` from 0.8.4 to 0.8.5.

## 0.6.4 - 2026-10-31

### Changed

- Update `@shivaedev/github` from 0.8.3 to 0.8.4.

## 0.6.3 - 2026-10-31

### Changed

- Update `@shivaedev/github` from 0.8.2 to 0.8.3.

## 0.6.2 - 2026-10-31

### Changed

- Update `@shivaedev/github` from 0.8.1 to 0.8.2.

## 0.6.1 - 2026-10-31

### Changed

- Update `@shivaedev/github` from 0.8.0 to 0.8.1.
- Update `@shivaedev/http` from 0.3.0 to 0.3.1.

## 0.6.0 - 2026-10-30

### Added

- GitHub provides `GitHubToken.fromEnvOrCli`: resolve `GH_TOKEN`, then `GITHUB_TOKEN`, then `gh auth token` through Effect's child-process service. Authentication failures carry `GitHubTokenError` with string reasons and a non-enumerable cause.

### Fixed

- Fleet consumes the shared token provider and pr-watch's typed-failure metadata.
- GitHub transport and artifact failure mappings retain their original non-enumerable cause. Watcher response, state and outage failures retain their causes.

### Breaking

- pr-watch preserves GitHub and HTTP errors in its failure channel. Match their original classes or tags instead of expecting every failure to be `WatchError`. Use `requestFailure` for display and retry metadata; it now returns metadata without replacing the error. `WatchError` requires a string `reason`; use `reason: "cooldown"` instead of `retryable: true` for a local cooldown.
- Replace the removed pr-watch `githubToken` Layer with `GitHubToken.fromEnvOrCli` from `@shivaedev/github/GitHubToken.ts`.
- The CLI uses Effect CLI and NodeRuntime. Signal interruption exits with 130 instead of 0; callers that treat interrupted watches as clean shutdowns must accept 130. Help and parse errors use Effect CLI's format. Replace `argumentsFor` and the static `help` export with `program` for CLI execution or `optionsFor` for validation of parsed settings. `program` now requires Effect CLI's standard environment services. `Watcher.poll` diagnostic callbacks now receive the original typed failure; use `requestFailure(failure).message` to render it. `confirmQueue(options, snapshot)` reads `GitHubHttp` from the Effect environment instead of a service parameter.
- Fleet PR watch streams also preserve these typed failures. Consumers that caught only `WatchError` must match the original GitHub or HTTP failure tags, or the existing authentication `ServiceUnavailable` tag.

## 0.5.5 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.
- Only failing checks required for the pull request mark it failing or stuck; optional app checks leave queued and auto-merge pull requests unblocked.

## 0.5.4 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.5.3 - 2026-10-28

### Fixed

- Confirm merge queue removal with GitHub's supported timeline event and preserve its dequeue reason.
- Report GitHub's GraphQL error messages when queue confirmation fails.
- Authenticate PR watching with `GH_TOKEN`, then `GITHUB_TOKEN`, then the signed-in `gh` account. Refuse to start with `GitHub authentication unavailable` when no token is available.

## 0.5.2 - 2026-10-27

### Fixed

- Pace PR polling only when remaining GitHub quota cannot sustain the observed request demand until reset. Ignore expired observations and name the limiting budget, remaining count, limit and reset time in quota pacing cooldowns.

## 0.5.1 - 2026-10-27

### Changed

- Release with updated workspace dependencies.

## 0.5.0 - 2026-10-26

### Added

- Work Fleet watches recorded Board responses once per response, including questions outside running Fleet work, with the question, item and author.
- Work Fleet's JSON watch accepts `--pr-events` to combine Fleet transitions with PR dequeue reasons, stuck queues, conflicts, disabled auto-merge, closed PRs and GitHub health events. Heartbeats are disabled unless `--heartbeat` is set.
- PR Watch exposes its watch runner and production watcher layer for applications that compose its polling engine, and includes GitHub's recorded reason in dequeue events.
- PR Watch reports stuck queue entries with conflicts or failing checks even when GitHub has cleared auto-merge.

## 0.4.5 - 2026-10-26

### Fixed

- Treat merged pull requests as terminal so cleared auto-merge requests and queue entries do not raise alerts, even when the reported state is still open. Auto-merge disabled on an open pull request still raises one alert.

## 0.4.4 - 2026-10-26

### Fixed

- Keep continuous PR watches running through network errors, request timeouts, GitHub server failures and rate limits. Report the failure cause, preserve saved observations and retry with bounded backoff, stopping after one hour without a successful round or immediately on permanent failures.

## 0.4.3 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.4.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.4.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.4.0 - 2026-10-25

### Added

- Configure quiet heartbeats with `--heartbeat SECONDS` (default 900; `0` disables heartbeats).

### Changed

- Emit heartbeats after a quiet period across polling rounds; every stdout line resets the period. Report quota cooldowns, errors and stops immediately.
- Keep watching when a PR's mergeability is pending: retain its previous snapshot or discovery-only tracking, skip its output and observe it again next round while other PRs continue.

### Breaking

- `GitHub.snapshot` returns `undefined` for pending mergeability instead of failing. Consumers must skip that PR's snapshot replacement and observe it again next round.
- Replace direct `waitForPoll` calls with `makeOutput(emit, heartbeatMilliseconds)` and route PR lines through its `emit` method and waits through its `waitForPoll` method so quiet time spans rounds.

## 0.3.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.3.0 - 2026-10-25

### Added

- Select PR transitions with `--events KIND,...`; reject unknown kinds at startup with the valid choices.
- Print unfiltered JSON health lines for heartbeats, errors, quota cooldowns and polling stops on stdout.

### Fixed

- Keep long quota-paced waits visible with interval heartbeats and the next poll time instead of silently sleeping.
- Exit non-zero after a failed round instead of swallowing the error and retrying indefinitely; retain successful snapshots and report rate-limit retry times.
- Keep rate-limit logs out of the CLI's JSON-line stdout stream.

## 0.2.0 - 2026-10-25

### Changed

- Send GitHub reads, queue-confirmation writes, conditional requests and Link pagination through effect-github. Keep polling slowdown and cooldown scheduling in the watcher, using shared resource observations and rate-limit retry instants. Permission failures retain the saved snapshot without imposing a quota cooldown.

### Breaking

- Provide effect-github’s `GitHub.layer` and `GitHubToken.fromEnv` when composing `GitHubHttp.layer`. Remove `Options.token` and the token arguments to `argumentsFor`, `program` and `GitHubHttp` methods; configure authentication through `GitHubToken` instead. `GitHubHttp.get` and `post` return decoded bodies, and `list` collects paginated bodies. Replace `httpResponse` helpers and `quota.observeBudget`/`Budget` with effect-github; `pollDelay` now accepts its rate-limit observations and an optional retry instant.

## 0.1.2 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.1.1 - 2026-10-18

### Fixed

- Publish against `@shivaedev/effect-service` 0.4.0 so consumers share the current service definitions.

## 0.1.0 - 2026-10-13

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/platform-node` and `@effect/platform-node-shared` 4.0.4 alongside it.

## 0.0.1 - 2026-10-12

### Added

- Emit `queued` when a PR enters the merge queue; report `auto-merge-off` only outside the queue, including a confirmed drop with auto-merge still off.
- Report already-stuck auto-merges on the first observation and stop polling merged or closed PRs while retaining their saved snapshots.
- Confirm missing queue refs against the PR’s GraphQL queue entry and auto-merge state before reporting a drop.
- Use Effect `FileSystem` and `HttpClient` for watcher IO; service layers require these native services, and the CLI supplies them with exact `@effect/platform-node` and `@effect/platform-node-shared` peers.
- Add `pr-watch` for many PRs or every open PR in a repository, with ETag REST polling, quota pacing and merge queue ref observations.
- Emit JSON lines for merged, closed, conflict, dequeued, auto-merge-off, checks-failed and stuck transitions.
- Persist snapshots for clean restart comparison; transient reversed transitions are not recovered and stdout is at-least-once across a crash.

### Fixed

- Fleet discovery keeps open PRs tracked across failed initial observations and clean restarts, so their later merge is reported once even if the first complete snapshot arrives after merging.
