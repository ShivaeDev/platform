# @shivaedev/pr-watch

One process watches pull request transitions across a repository. It gives an orchestrator event lines for merges, conflicts, queue drops and stuck auto-merges, with a saved snapshot that survives a restart.

## Keep the whole repository in view

Polling each PR with a separate process repeats setup and burns quota. `pr-watch` shares queue discovery, uses REST ETags and discovers new PRs in fleet mode.

```sh
pr-watch --repo acme/project --fleet
```

```text
{"branch":"feature","event":"merged","head":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","number":42,"title":"Ship the feature"}
```

Each PR event occupies one JSON line with its PR number, observed head SHA, head branch and title. Health lines share stdout so an orchestrator can distinguish a quiet watch from a stopped one.

An agent that owns one pull request blocks on its result instead and acts on the exit code:

```sh
pr-watch wait --repo acme/project 42 --timeout 540
```

```text
{"checks":[{"name":"verify","runId":4273}],"head":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","number":42,"result":"checks-failed"}
```

## Run the watcher

Each successful observation compares a PR with its saved snapshot. The first observation establishes a baseline and reports any existing conflict, including before auto-merge or queue entry. If the PR is already queued or has auto-merge enabled with conflicts or failing required checks, it immediately emits `stuck` and the corresponding `conflict` or `checks-failed` events. Failed requests and invalid responses retain the previous snapshot. Pending mergeability skips that PR silently, keeps its previous snapshot or discovery-only tracking, and reads it again next round while other PRs continue normally. Checks and queue refs are polled even when the PR detail response is unchanged.

```sh
pr-watch --repo acme/project 42 57 --state ./watch-state.json
pr-watch --repo acme/project --fleet --interval 60 --state ./fleet-state.json --events dequeued,stuck,conflict,auto-merge-off,closed
pr-watch --repo acme/project 42 --once
```

Choose explicit PR numbers or `--fleet`. Fleet mode polls all open PRs and discovers PRs opened after startup. Discovery saves open PR numbers before requesting queue refs and full snapshots, so a failed initial observation does not lose the PR. PRs already recorded in the state file stay tracked when they disappear from the open list, so their merge or closure can be observed. After that terminal observation, they stay in the state file but leave the polled set, including after a restart. Keep one watcher per state file. The default state path is `.pr-watch/OWNER-REPO.json`; a file from another repository or an invalid file causes startup to fail instead of resetting history.

`--interval SECONDS` sets the minimum interval (default 60, minimum 1). `--heartbeat SECONDS` sets the quiet heartbeat period (default 900, or 15 minutes); `0` disables heartbeats. Every stdout line restarts that period. `--once` performs one observation round and exits; a failed round exits unsuccessfully. `--api-url URL` sets the REST base for GitHub Enterprise or a synthetic server, allowing HTTPS or loopback HTTP. The GraphQL endpoint is the same base with `/graphql` appended, or `/api/graphql` for an Enterprise `/api/v3` REST base. `--help` lists the commands. Errors also go to stderr. Continuous watches retry transient request failures; permanent failures exit non-zero after reporting health on stdout. SIGINT and SIGTERM interrupt the watcher and print a `stopped` line.

### Events

`--events KIND,...` selects which PR transitions reach stdout, for example `--events dequeued,stuck,conflict,auto-merge-off,closed`. Without it, all transitions are printed. An unknown kind fails startup with the valid choices. Filtering still saves each successful snapshot, so omitted transitions are acknowledged and do not reappear on the next run.

The watcher emits these transitions, once per successful comparison:

| Event            | Transition                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------- |
| `merged`         | The PR becomes merged.                                                                                        |
| `closed`         | An open PR closes without merging.                                                                            |
| `conflict`       | An open PR is first observed with a conflict, becomes `dirty`, or has a conflicting new head.                 |
| `queued`         | An open PR enters the merge queue.                                                                            |
| `dequeued`       | A previously queued open PR has no queue ref, and its own queue entry and auto-merge request are both absent. |
| `auto-merge-off` | An open PR's auto-merge is disabled outside the queue after being enabled or queued.                          |
| `checks-failed`  | An open PR changes from no observed failing required checks to failing required checks.                       |
| `stuck`          | An open PR enters the queue or enables auto-merge with conflicts or failing required checks.                  |

Failure evidence includes only checks that GitHub marks required for the PR through branch protection or repository rulesets: completed check runs with `failure`, `timed_out`, `cancelled`, `action_required`, `startup_failure` or `stale`, and individual commit statuses with `failure` or `error`. Pending, successful, neutral and skipped check runs do not count as failures. Failing or pending optional app checks do not mark a PR failing or stuck. When failures are observed, GraphQL `isRequired` metadata identifies which check runs and status contexts apply to this PR. Failed or incomplete metadata observations retain the previous snapshot. Checks use the current head SHA and include all response pages. Queue discovery uses the REST matching refs endpoint, recognizing `gh-readonly-queue/.../pr-N-...` names; it does not discover queue membership from auto-merge settings. Entering the queue emits `queued` even when GitHub clears the auto-merge request. A queued PR never emits `auto-merge-off`. When a previously queued open PR loses its refs, a GraphQL request confirms the PR’s own queue entry and auto-merge request. Either one still present retains its previous queue membership during a rebuild. A confirmed drop with auto-merge still off emits both `dequeued` and `auto-merge-off`. The `dequeued` line includes `reason` from GitHub's most recent dequeue timeline event, or `Queue entry removed; GitHub supplied no reason` when unavailable. A failed, incomplete or errored confirmation retains the last successful snapshot.

### Health lines

Health lines always reach stdout, including with `--events`. They have `event` and an ISO UTC `at` timestamp rather than PR fields:

| Event       | Meaning                                                                                                                                                                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `heartbeat` | No line has printed for `--heartbeat` seconds while the process waits for its next poll. `nextPollAt` gives its scheduled time. The heartbeat period spans polling rounds and continues during quota pacing.                                                                        |
| `cooldown`  | Quota pacing or retry backoff extends the interval. `message` explains the wait, `nextPollAt` gives its end and `delayMs` gives its duration. A failed `--once` round with a known retry instant reports `nextPollAt`. This line prints immediately, even with heartbeats disabled. |
| `error`     | An observation or startup operation failed. `errorTag` identifies the original failure and `message` describes it; no failed observation replaces a saved snapshot.                                                                                                                 |
| `stopped`   | The program finished, failed or was interrupted. `reason` distinguishes these outcomes.                                                                                                                                                                                             |

Continuous watches report network errors, 30-second request timeouts, HTTP 5xx responses and rate limits, then retry another poll. Error messages name the network error, timeout, HTTP status and request path, or rate-limit resource. Retry waits follow [`backoff` from `@shivaedev/errors/backoff.ts`](https://github.com/ShivaeDev/platform/blob/main/packages/errors/README.md#retrying-a-transient-failure): they start at the configured minimum interval and double after each consecutive failed round up to five minutes, and each lasts between four fifths and six fifths of its delay, at five minutes too; a longer configured interval, quota pacing and GitHub’s retry instant can extend that wait. A successful round resets the backoff. Successful observations from a partially failed round stay saved and acknowledged. After one hour without a successful round, the watch reports the last cause and exits non-zero; this deadline also bounds a longer cooldown. Permanent errors such as HTTP 401, permission-denied 403, missing-repository 404, invalid arguments or invalid state stop immediately. Periodic heartbeats continue during waits unless disabled. `--once` also prints a stop after its result. Health lines do not add GitHub requests. A pipe receives lines as they are written, without waiting for process exit.

### Quota cost

At a 60-second interval, for N open PRs, one page of checks per PR and one page of queue refs, the watcher sends up to `60 × (3N + 1)` REST requests per hour. Fleet mode adds up to `60 × max(1, ceil(open PRs / 100))` discovery requests. Each additional check, status or queue page adds 60 requests per hour. Each open PR with observed failures adds one GraphQL request per 100 check contexts to identify required checks. Each suspected queue drop adds one GraphQL request for that PR in that round. Merged and closed PRs make no further requests after their terminal observation. With no active PRs, queue discovery also stops; fleet discovery continues.

These are request counts, not necessarily charged quota. With authentication, a successful ETag conditional request returning 304 costs zero primary rate-limit quota. Every REST endpoint sends `If-None-Match` after receiving an ETag and reuses its successful cached body on 304. Initial requests, changed responses and endpoints without ETags consume quota normally. Caches are in memory, so a restart makes fresh requests. Secondary limits still apply.

Polling slows only when the observed round's request count would exhaust a budget before its reset. The delay spreads that demand across the remaining reset window, with no wait beyond reset unless GitHub supplies a later retry instant. Expired observations no longer affect pacing. Each quota pacing cooldown names the limiting resource, remaining count, limit and reset time. Rate-limited requests honor the GitHub client's `retryAt`, derived from `Retry-After` or the primary reset instant. Successful rounds with exhausted primary quota schedule the next poll at reset. Permission failures remain failed observations without a quota cooldown. No further request starts during a known cooldown.

### Restart and delivery limits

The state file records discovered open PR numbers and the last successfully compared snapshot per PR. Snapshot replacement is atomic and follows output. A clean restart compares each persisted open snapshot with the next successful observation, emits the defined events for those differences and does not repeat previously saved events. A discovered PR whose first full snapshot is merged or closed emits that terminal event, including after a failed initial observation or a restart. Differences that do not match an event, such as a title edit, still update the saved snapshot.

Transitions that reverse between observations, including while the watcher is down, are not recovered. For example, leaving and rejoining the merge queue before the next observation produces no `dequeued` event. Stdout delivery is at-least-once across a crash: a crash after output but before the state replacement can repeat a line. There is no event history or acknowledged output protocol.

### Wait for one pull request

`pr-watch wait --repo OWNER/REPO NUMBER` blocks until that pull request has a result, prints the result as one JSON line on stdout and exits with the result's code. It runs the watcher's polling loop for that one PR, so it reads GitHub the same way: a 60-second interval, conditional requests, retry backoff and quota pacing. Nothing reaches stdout before the result. While it waits, stderr receives at most one progress line a minute, such as `Waiting for PR 42: required checks (blocked)`, which also names the last failed poll while retries continue.

| Result          | Exit | Meaning                                                                                                                                                                  |
| --------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `passed`        | 0    | No required check failed and GitHub reports the PR's mergeable state as `clean`, `unstable` or `has_hooks`. Failing optional checks do not hold it back.                 |
| `checks-failed` | 2    | A required check failed. `checks` lists every failing check run and commit status on the head with its `name`, and `runId` when the check run belongs to an Actions run. |
| `conflict`      | 3    | The PR has a merge conflict.                                                                                                                                             |
| `dequeued`      | 4    | The PR left the merge queue without merging. `reason` comes from GitHub's dequeue event, as in the watcher's `dequeued` line.                                            |
| `merged`        | 5    | The PR merged.                                                                                                                                                           |
| `closed`        | 6    | The PR closed without merging.                                                                                                                                           |
| `timeout`       | 7    | `--timeout SECONDS` passed first. `pending` names what the wait still needed, with `mergeableState` when GitHub reported one.                                            |

Every result line carries `result`, the PR `number` and, once observed, the `head` SHA. A queued PR is followed through the merge queue: while it is queued the wait ignores its checks and ends with `merged` or `dequeued`. A PR whose merge GitHub blocks for something other than checks, such as a required review, keeps a mergeable state of `blocked` and waits until it changes or the timeout passes.

`pending` is `observation` before any successful observation, `mergeability` while GitHub is still computing whether the PR can merge, `merge queue` while it is queued and `required checks` otherwise. The timeout ends the wait at its deadline, or when the poll in flight at the deadline finishes; each GitHub request times out after 30 seconds.

Exit code 1 means the wait could not run, for example because GitHub does not know the PR, the arguments are invalid or authentication is missing. The message goes to stderr and stdout stays empty.

The wait saves its snapshot in `.pr-watch/OWNER-REPO-NUMBER.json` unless `--state PATH` names another file, so a second run continues from the first. A PR that left the queue between two runs ends the second run with `dequeued`, a merged PR ends it with `merged` again, and after a new push the second run waits for a fresh observation instead of repeating the previous head's failure. `--api-url URL` works as for the watcher.

One wait sends four REST requests a minute: the queue refs, the PR detail, its check runs and its commit status, plus one for each additional page. GitHub answers unchanged reads with 304, which costs no primary quota. A failed check adds one GraphQL request per 100 check contexts to identify required checks, and a PR that leaves the queue adds one GraphQL request to confirm it.

### Compose the engine

`watch(options, { heartbeat, once }, emit, diagnostic)` from `@shivaedev/pr-watch/program.ts` runs the same polling, health reporting and retry loop as the CLI without parsing arguments. `heartbeat` is milliseconds; `0` disables routine heartbeats. `emit` receives a `WatchEvent` value from `@shivaedev/pr-watch/outputEvent.ts`; `diagnostic` receives a message string. Both callbacks return Effects, and their failure and service requirement types remain in the runner’s Effect. `TransitionEvent`, `HealthEvent` and their union `WatchEvent` are exported Schemas discriminated by `event`. The CLI writes each value through `encodeJsonLine`, which returns one JSON line including its trailing newline. The runner requires `Watcher`; `watcherLayer` from `@shivaedev/pr-watch/watcherLayer.ts` supplies the production services, native file system, fetch client and GitHub authentication. Scope and interruption stay with the caller. `waitFor(options, diagnostic)` from `@shivaedev/pr-watch/waitFor.ts` runs the wait for one PR and returns its `WaitResult` from `@shivaedev/pr-watch/waitResult.ts`, with `waitExitCodes` giving each result's exit code; `options` takes `apiUrl`, `number`, `repository`, `stateFile` and an optional `timeout` in milliseconds, and `diagnostic` receives the progress lines. `Options.numbers` is read each poll, so a caller can supply a getter to include newly published PRs without restarting the engine.

Import `Watcher` from `@shivaedev/pr-watch/watcher/service.ts`, `GitHub` from `@shivaedev/pr-watch/github/service.ts`, `GitHubHttp` from `@shivaedev/pr-watch/github-http/service.ts`, and `StateFile` from `@shivaedev/pr-watch/state-file/service.ts`. Each service declares its dependencies once and yields them inside its operations. `GitHubHttp` owns only its request count and cooldown instant; the other services own no initializer state. Layers choose their lifetime.

For a single round, call `poll(options, previous, emit, diagnostic)` from `@shivaedev/pr-watch/watcher/poll.ts` with `watcherLayer` provided to the resulting Effect. The orchestration yields `Watcher`, whose `targets`, `observe` and `save` operations bind discovery, observations and persistence to their declared dependencies. The generic output and diagnostic computations keep their own failure and environment types. Output remains interruptible before the snapshot is saved, and a completed output is followed by an uninterruptible snapshot replacement.

The exported `StateFile.layer` requires Effect `FileSystem`. `GitHubHttp.layer` requires the `GitHub` client service from `@shivaedev/github/github/service.ts`, which owns authentication, conditional representations, Link pagination and rate-limit observations. Provide that client's `GitHub.layer` with Effect `HttpClient` and `GitHubToken.layerOrCli()` from `@shivaedev/github/GitHubToken.ts`; this Layer requires `ChildProcessSpawner` and reads `GH_TOKEN`, then `GITHUB_TOKEN`, then `gh auth token`. If authentication is unavailable, startup fails with `GitHub authentication unavailable; set GH_TOKEN or GITHUB_TOKEN, or sign in with gh`. Watcher `Options` contain polling and repository settings; authentication belongs to the Layer. The CLI supplies these Layers, `NodeServices.layer` and a `FetchHttpClient` layer that refuses redirects. GitHub and HTTP failures retain their original typed errors through the watcher. Watcher validation, state and response failures use `WatchError.reason`; wrapped failures retain a non-enumerable `cause`. Retry policy matches classes and fields. The CLI uses Effect CLI and NodeRuntime; SIGINT and SIGTERM interrupt the watch, print the interrupted stop and exit with status 130.

### Install

Install with Node 24 or later and the repository's Effect peer version:

```sh
npm install @shivaedev/pr-watch effect @effect/platform-node @effect/platform-node-shared
export GH_TOKEN=YOUR_READ_ONLY_TOKEN
```

`GH_TOKEN` takes precedence over `GITHUB_TOKEN`. The token needs read access to pull requests, repository refs, check runs and commit statuses. Required-check classification uses authenticated GraphQL access to check-run and status-context requirement flags. Queue-drop confirmation reads the PR’s merge queue entry and auto-merge request through GraphQL. Without a token, only public repositories are accessible and GitHub's authenticated conditional-request quota exemption does not apply.
