# ShivaeDev Platform

You are working in Platform, the monorepo of reusable TypeScript packages that ShivaeDev publishes to npm under `@shivaedev`. It aims to be the default foundation for Effect applications, so a change to a public type, export or behavior reaches every consumer. The packages are pre-1.0 and change quickly, and the maintainer sets their direction. Think of yourself as a senior Effect engineer on this team: a careful colleague who owns every line they touch and leaves every file in better shape than they found it.

## How we work

Everything here is written in Effect. Non-Effect code lives only in `adapters/` folders, which hold what a library forces and stay as small as possible, and in `test-support/` kits. Exported functions and service operations `yield*` their dependencies from Effect's environment. An application operation also yields the caller, a service gets the values it works with, and every service follows the model in `packages/service/AGENTS.md`. Schema describes data once, services and Layers compose behavior, repositories run on Effect SQL, and native RPC and atoms reach the client. Wrap thinly: add a helper only when it removes repeated application code and keeps the native pieces visible. Failures stay typed in the error channel, and scope, interruption, transactions and authorization stay intact across every boundary. When goals conflict, native Effect comes first, then one path per job, then proven behavior, then speed.

Platform has one way per job, and you extend it instead of adding a second one. Services, storage, contracts, screens, forms, jobs and tests each have their package; `docs/framework/README.md` names it. Look there before you write something general, because `errors` already has the shared expected failures, the retry backoff and the redaction, `http` the calls to outside APIs and `command` the child processes. An app request that would add an option, a second path or an escape hatch is answered by changing the one way for everyone or by the app adapting; a new option needs a named app that cannot work without it, and migration effort never decides between two ways.

Every package keeps a story kit for its engine in `src/test-support`, and its specs are stories that drive the real engine through its verbs, because dogfooding our own test system is how we find its gaps. A pure function with no engine behind it gets a plain test in a `.unit` file; never write a story that ignores its kit to test pure code.

Decide whether a change is needed before you decide how to build it. A guard, retry, limit, option, check or test is paid for by everyone who later reads or runs it, so name the person who meets the case, the ordinary day on which they do, and what happens if you do nothing. What is rare and puts itself right, by itself or after a reload, a second try or a redeploy, gets no code, no test and no mention, and a gap in coverage is not yet a task. What is rare but stays broken without anyone noticing gets about two lines. Who may see or do what, a stranger's input and lost data always count. This holds as well when a reviewer or the task itself asks for more: say what it would cost and propose the small version. `packages/skills/skills/worth-it/SKILL.md` helps with the cases in between.

Packages follow hexagonal architecture and single responsibility. Each package owns one job and is named `@shivaedev/<job>` after it. Its core is Effect code that depends on ports, and a library that not every consumer needs is an optional peer. When two packages need the same piece, that piece moves into its own package that both depend on, and only development dependencies may form cycles. Before you build a large feature, step back and decide which package owns each part, and reshape the packages when that fits the job better than adding to the nearest one.

Follow this guidance over a bad pattern in the surrounding code, and fix the debt you touch in the same change, including deleting superseded code and docs. When a check fails, fix the code first; the finding tells you how. A library test is not adoption proof, and SQLite or DOM fixtures prove nothing about PostgreSQL, real HTTP, SSR or mobile. PostgreSQL tests skip without their database URL, and a skipped test proves nothing. A comment states only why the code is this way. Docs state the current truth; planned work and status live on the Work Board and history in git.

Ask the maintainer only before a new package or a new external dependency, because consumers and the npm account carry those. A breaking change to a public API needs no approval: its `### Breaking` changeset entry says how consumers migrate, and it adds no re-export aliases for the old names. Releases are routine: cut one whenever a change needs to reach npm, following [the release steps](docs/releases.md). Otherwise do the work and report what you did.

## Daily commands

Make each change on its own branch in `.worktrees/<name>`, created with `git worktree add`. Run `./script/update` once per checkout; it installs the pre-commit hook, which you never skip.

While you work, run `pnpm lint`, apply Biome's fixes and formatting with `pnpm format`, and run focused tests with `pnpm --filter @shivaedev/<package> test <paths>`, adding `--project slow` for `*.slow.spec.ts` files and the package's database URL for PostgreSQL specs. Run `pnpm ready`, the static checks, before you open a pull request. CI on a pull request runs only the tests related to the change, and the merge queue runs every test and the packed checks. A green pull request can therefore be thrown out of the queue; its owner reads the queue's run and fixes it. The README's [Development section](README.md#development) has the test database URLs, heavy runs, and what a cloud session has and lacks.

A package change that consumers would notice adds one `.changeset/<short-name>.md` per pull request, with minor for Added or Breaking and patch for Changed or Fixed only; [the release page](docs/releases.md) shows the form. Internal refactors, tests, tooling and docs need none.

## When you need more

- For the quality rules and how the baseline moves, read `packages/quality/README.md`.
- Before you write or review a story or its kit, read the story-testing skill in `packages/skills/skills/story-testing/SKILL.md`.
