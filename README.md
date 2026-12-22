# ShivaeDev Platform

Reusable TypeScript packages for Effect-based applications. The packages share native Effect data, service and lifecycle conventions. Published packages may change quickly before 1.0.

## Native Effect framework

The [framework design](./docs/framework/README.md) explains the application path and its boundaries.

Every package has a README for people and agents using it and a short `AGENTS.md` for agents changing it. Published packages ship their README, and `docs/` where they have one, to npm; agent instructions stay in the repository.

## Packages

- [`@shivaedev/service`](./packages/service): Declared service dependencies and private initialization, kept as native Effect services with native Layers and caller-owned scopes.
- [`@shivaedev/changes`](./packages/changes): Commit-bound change channels that publish recorded changes only after their transaction commits.
- [`@shivaedev/sql`](./packages/sql): Rows described once with an Effect model for writes, filters and decoded reads, through small repositories over native Effect SQL, transactions and migrations.
- [`@shivaedev/contract`](./packages/contract): Query, command and stream declarations with typed rejections and refresh dependencies, compiled to native Effect RPC and bound to native AtomRpc queries.
- [`@shivaedev/build`](./packages/build): An application's build setup: the generator that writes each defined module's wire and browser contract from its operations' `run` types.
- [`@shivaedev/form`](./packages/form): Schema-based forms that keep input values, decoded submissions and fresh server data together, with optional React bindings.
- [`@shivaedev/react`](./packages/react): Readable state for native Effect atom queries and actions, editors that join a record to its form, and session-owned client state.
- [`@shivaedev/native`](./packages/native): One declaration of the phone app that wraps a web application, the Android and iOS projects generated from it, their signed releases to testers, the start of its page on the phone, the page origins its host admits and the files that connect it to the site.
- [`@shivaedev/jobs`](./packages/jobs): Schema-defined PostgreSQL jobs and scoped pg-boss workers on the application's Effect services.
- [`@shivaedev/test`](./packages/test): One Effect Vitest runner for tests and reusable fixtures, with the application's services and a controlled clock.
- [`@shivaedev/test-sql`](./packages/test-sql): PostgreSQL test fixtures prepared once, per-test rollback and isolated databases for real commits.
- [`@shivaedev/test-story`](./packages/test-story): Tests that read like short stories and run the real engine: a spec names its setup in domain words and acts through the application's verbs.
- [`@shivaedev/platform`](./packages/platform): The framework in one dependency: a code-free shell that depends on every runtime piece, for applications that import each piece by its own name.
- [`@shivaedev/errors`](./packages/errors): The shared failure taxonomy, typed field rejections and redaction of sensitive values, safe in the browser.
- [`@shivaedev/environment`](./packages/environment): One fail-closed answer to whether a process is a deployment: only `NODE_ENV=development` or `test` means development.
- [`@shivaedev/http`](./packages/http): Bounded bodies, typed status failures with retry hints, Fetch API handlers and client addresses for Effect's HTTP client and server.
- [`@shivaedev/webhooks`](./packages/webhooks): Signed webhook deliveries verified, deduplicated and recorded with their queued work in one transaction.
- [`@shivaedev/identity`](./packages/identity): Request identity, session resolution, transport trust and permission checks, with an optional Better Auth adapter.
- [`@shivaedev/server`](./packages/server): The application host: migrations, native RPC and static assets over Node HTTP, session checks, redacted diagnostics, trace export, development mode and a runtime for Promise callers.
- [`@shivaedev/mcp`](./packages/mcp): Identity-aware Effect MCP tools mounted on the application host.
- [`@shivaedev/rate-limit`](./packages/rate-limit): Per-key rate limits with memory and PostgreSQL stores.
- [`@shivaedev/email`](./packages/email): Transactional email with Resend and durable Effect jobs.
- [`@shivaedev/events`](./packages/events): Durable event history and rebuildable SQL projections.
- [`@shivaedev/reconciler`](./packages/reconciler): Change-driven background reconciliation with scoped supervision.
- [`@shivaedev/discord`](./packages/discord): Discord integrations for Effect applications.
- [`@shivaedev/agent`](./packages/agent): Shared agent execution conventions, with integrations for [Claude Code](./packages/agent-claude-code), [Codex](./packages/agent-codex), [OpenCode](./packages/agent-opencode) and [Pi](./packages/agent-pi).
- [`@shivaedev/command`](./packages/command): Child processes run to completion with typed exit failures, scoped lifetimes and explicit cwd and env.
- [`@shivaedev/supervisor`](./packages/supervisor): Scoped local process supervision.
- [`@shivaedev/script`](./packages/script): Scripts for Effect applications.
- [`@shivaedev/test-kits`](./packages/test-kits): Reusable story building blocks for Platform applications.
- [`@shivaedev/browser-check`](./packages/browser-check): Local screenshots and smoke checks for running Platform apps.
- [`@shivaedev/access`](./packages/access): Browser-safe role declarations and permission checks.
- [`@shivaedev/admin`](./packages/admin): Explicit admin page contracts and a protected native Effect RPC registry.
- [`@shivaedev/github`](./packages/github): Typed GitHub REST and GraphQL requests, conditional reads and resource budgets.
- [`@shivaedev/pr-watch`](./packages/pr-watch): One REST watcher for pull request transitions across a repository.
- [`@shivaedev/create-app`](./packages/create-app): Creates and installs an application from the maintained starter and merges later starter releases into it.
- [`@shivaedev/deploy`](./packages/deploy): Composable Railway web and worker services with overridable migration, proxy and draining defaults.
- [`@shivaedev/releases`](./packages/releases): Explicit changesets and reproducible workspace releases.
- [`@shivaedev/quality`](./packages/quality): Opinionated repository quality policy with shared tooling and minimal setup; counted existing debt keeps adoption practical without weakening the checks.
- [`@shivaedev/types`](./packages/types): Type-only helpers shared by the packages, such as `Bivariant`.
- [`@shivaedev/heavy-lock`](./packages/heavy-lock): Shared advisory lock that runs cooperating heavy commands one at a time across repositories.
- [`@shivaedev/local-postgres`](./packages/local-postgres): Shared local PostgreSQL service preparation that preserves existing databases and data.
- [`@shivaedev/vitest-rerun`](./packages/vitest-rerun): Reruns failed Vitest tests in a fresh process and lists the tests that only passed on a rerun in `flaky-tests.json` beside the JUnit report.
- [`@shivaedev/skills`](./packages/skills): ShivaeDev's shared agent skills, distributed as committed repository files with simple updates and drift checks.

Work Board, Work Fleet and the Work Board plugin are applications built on these packages, maintained in [ShivaeDev/work-apps](https://github.com/ShivaeDev/work-apps). This repository's plugin marketplace still installs the plugin with `/plugin install workboard --marketplace ShivaeDev/platform`; it builds the plugin from that repository.

No package has a root entry or a module that re-exports another. Published packages export their source modules through one `"./*.ts"` pattern, so a module's import path is its path inside the package's source folder. You import the module that defines what you need, such as `import { transact } from "@shivaedev/sql/transact.ts"`, and a bundler sees only what you use.

## Development

For a new application, follow the [framework quickstart](./docs/framework/quickstart.md). An application depends on `@shivaedev/platform` and takes `@shivaedev/test-story` and `@shivaedev/quality` for development, and its `pnpm-workspace.yaml` hoists `@shivaedev/*` so the pieces platform brings resolve; the [platform README](./packages/platform/README.md) explains the setup. This workspace hoists the scope too, because `examples/starter` resolves its pieces from the root.

Requirements:

- Node.js at the version in `.node-version` for development and CI; published packages need Node 24 or newer, so deployment hosts such as Vercel can use Node 24
- pnpm through Corepack, at the version in `package.json`'s `packageManager`
- Docker, or PostgreSQL client tools (`psql`) when reusing a native local service

```sh
corepack enable
./script/update
pnpm ready
```

`./script/update` runs from any working directory and calls `pnpm run setup`, which installs frozen dependencies, installs the pre-commit hook with `quality hooks install`, and prepares the database. The hook runs only Biome's lint and format checks on the staged content of the staged files, on a local checkout and in a Claude Code cloud session alike; files under `examples/starter`, which has its own Quality config, are left to CI. CI is the full gate on every pull request; run `pnpm ready` for its static checks locally. Setup runs none of the workspace build, lint, typecheck or test gates. The root `pnpm ready` is the fast static gate: Biome lint and format checks, repository rules, the changelog check, `pnpm audit engines`, which fails when an installed package does not support the running Node.js or platform, and typechecking. CI runs the full test suite, builds and package archive checks; `pnpm test`, `pnpm build` and `pnpm test:package` remain available separately, and `pnpm test --workspace` also runs the root `script/` tests as the `orchestration` project. Shared service management comes from `@shivaedev/local-postgres`; the setup script owns the workspace database names and schemas. Setup starts no application server; the starter uses ports 3000 and 5173. Docker client fallback and service startup refuse remote Docker contexts; use a local daemon or a local service with `psql`.

In a Claude Code cloud session, `.claude/hooks/session-start.sh` makes the session ready before it starts: it installs the Node version of `.node-version` and the PostgreSQL release of the pinned local image from the PGDG apt repository, serves PostgreSQL on the port that local setup expects without TLS, like the container does, and without waiting for the disk, like CI does, runs `./script/update` when its inputs changed, and exposes Node on the session's PATH. A second run at the same time waits for the first. The repository states every version, so the cloud environment needs no update when one moves. A cloud sandbox has no IPv6 loopback, runs as root and has no Docker daemon, so the specs that need those fail or skip there.

Local setup starts or reuses one PostgreSQL service on `127.0.0.1:55432`. Setup never stops or removes an existing service or volume.

`DATABASE_URL` defaults to `postgresql://postgres:postgres@127.0.0.1:55432/platform_dev`. `TEST_DATABASE_URL` supplies the connection settings for tests, with a base name of `platform_test`; each package receives its own suffixed database. Shell settings take precedence over `.env.local`.

| Test variable                         | Database                 |
| ------------------------------------- | ------------------------ |
| `PLATFORM_SQL_TEST_DATABASE_URL`      | `platform_test_sql`      |
| `PLATFORM_JOBS_TEST_DATABASE_URL`     | `platform_test_jobs`     |
| `PLATFORM_TEST_SQL_TEST_DATABASE_URL` | `platform_test_test_sql` |

`pnpm db:setup` creates missing development and package-specific test databases without dropping anything. Each package's tests prepare their own objects in their separate database. Local preparation and `pnpm test` validate each database name and refuse remote hosts, development databases, shared test targets or connection overrides. Existing databases and data are preserved.

`pnpm test` and CI select the package variables through the shared PostgreSQL test-environment module in `script/lib`, using these defaults. Each variable can override its own connection settings while retaining its package-specific database name. Individual package test commands accept those variables directly; use the corresponding local URL above to run PostgreSQL coverage.

Run focused tests with `pnpm --filter @shivaedev/<package> test <paths>`. The shared pnpm configuration resolves workspace sources, so these commands work before any build. The `quality` and `shivaedev-skills` bins run their sources too: in the workspace each `bin` points at a `bin/source.ts` launcher, and `publishConfig.bin` packs the published bin at `dist/cli.js`. Add `--project slow` for `*.slow.spec.ts` files, which the default run skips. For example, after local setup:

```sh
PLATFORM_SQL_TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/platform_test_sql pnpm --filter @shivaedev/sql test src/namedRows.spec.ts
```

CI runs each workspace test shard through [`@shivaedev/vitest-rerun`](./packages/vitest-rerun) with Vitest retries disabled. On pull requests and in the merge queue, the failed tests run once more in a fresh Vitest process; the shard fails if that rerun fails, and recovered tests appear in the job summary and in `.ci/flaky-tests.json`, where flaky-test tracking picks them up. A recovered test does not fail `verify`.

After `pnpm db:setup`, each test shard turns off `fsync`, `full_page_writes` and `synchronous_commit` for CI's PostgreSQL, because CI throws the server away and its tests would otherwise wait for the disk. It also turns on `log_checkpoints`, `log_connections`, `log_disconnections` and `log_lock_waits`, and it fails unless a new session reports all seven. When the shard fails, or `.ci/flaky-tests.json` lists a recovered test, the shard keeps the PostgreSQL container's log as the `postgres-log-<shard>` artifact for 7 days.

Packed starter is the single pre-merge generated-app check. It runs in the merge queue, where every change must pass it, and on the release PR; other pull requests skip it. It runs `check:published --archives .ci/packages` with the packed create-app command and installs each pinned package as the next release would publish it. A pinned package comes from the PR’s archive when the release planner, run on the checked commit's pending changesets, releases it: a changeset names it, it depends on a package the plan releases, or its packed dependencies, optional dependencies or peers differ from its published manifest. It also comes from the archive when its version is not on npm. Every other pinned package comes from npm, so a package the next release leaves alone still exposes published type and peer mismatches that workspace sources can hide. The check logs each pinned package's source and the changeset, released dependency or declaration change behind it.

Pending changesets choose archives only while the packed create-app version is already on npm. A release PR and its merge group carry a create-app version npm does not have yet, and the changesets still pending there wait for a later release, so that commit takes archives only for unreleased versions and declaration changes. An approved release therefore cannot publish a create-app that relies on a changeset the release leaves out. A pull request queued behind a release, or run after a release merged and before publishing put its packages on npm, is in the same position: its own changeset selects nothing, so its packed checks fail if its starter change needs that changeset, and pass when run again after publishing. The check does not prove that the create-app on npm today works, or that the published versions of planned packages work with the current starter. There is no post-publish starter workflow.

CI does not run on main: the merge queue ran it on the exact commit that becomes main, and nobody can push past the queue.

A green pull request has run the tests related to it, dependants in other packages included; the merge queue runs all of them. The queue can therefore throw out a green pull request, and its owner reads the queue's run, fixes it and queues it again. Vitest's `--changed` picks the related tests by their imports. A change that imports cannot trace, such as the lockfile, a manifest, a workflow or the starter, runs every test, by the `forceRerunTriggers` in `script/test/adapters/workspace.ts`. The release PR runs everything too.

The number of test shards stands in the matrix of the `tests` job. The shards share the test files so that all of them end at about the same time, by the seconds each file took in the last merge-queue run that was over ten minutes before the checked commit was made, so that every shard finds the same run. A file of a single-worker project such as `:heavy` counts in full plus its start-up, because it runs alone after the others; any other file counts its seconds divided by the parallelism a runner reaches. The `timings` job of a merge-queue run saves the shards' JUnit reports as the `test-balancing` artifact for that.

Each shard's `coverage-tests-<shard>` artifact holds the LCOV report, `measured-commits.txt`, the final JUnit report, `flaky-tests.json` when a test recovered, and `job.txt` with the shard job's check run ID. The artifacts of a pull request other than the release PR also hold an empty `partial-run.txt`, because their LCOV report covers only the changed files. It tells Tally to report the coverage of the added lines and no project total. Coverage for a commit on main comes from its `merge_group` run; the first line of `measured-commits.txt` is that merge commit, and the second is its first parent.

[Work Fleet](https://github.com/ShivaeDev/work-apps/tree/main/packages/work-fleet) and the Work Board run from a checkout of their own repository, with its own dependency pins, so this repository does not install them. Start a Fleet for this Board from this repository's root with that checkout's `script/work-fleet`, such as `script/work-fleet up .work`, with one foreground supervisor per Board directory.

### Heavy runs

`build`, `typecheck`, `test` and `test:package` queue on a machine-wide lock shared with other repositories; a waiting run names the holder, and CI skips the lock. The root `ready` takes this lock only during typechecking. Run the scripts directly: they take the lock themselves, so do not wrap them in a lock by hand. Run other heavy commands, such as a focused PostgreSQL suite, through `pnpm heavy <command>`. The scripts run [`@shivaedev/heavy-lock`](./packages/heavy-lock) from source, so they work before anything is built; its README describes the protocol.

### Packed consumers

`pnpm test:package` packs every publishable package once, validates its manifest, source maps and packed files, then installs clean consumers from the tarballs. Consumers use the catalog Effect versions, reject duplicate Effect installations, import every exported module under bundler and NodeNext resolution, check Platform's declarations with one TypeScript 7 compiler, reject `any` exports and run executable bins against real input, except create-app, which the packed starter runs. Executable packages on the Node platform declare its shared layer as an exact peer, because their consumers omit the repository's Effect overrides.

Consumer type-error fixtures live in `script/package-check/fixtures`; declarative cases beside the runner describe optional-peer consumers and executable input. CI runs this gate in the merge queue and on the release PR.
