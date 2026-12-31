# ShivaeDev Platform

One way to do each job in an app written in Effect: TypeScript packages that ShivaeDev publishes to npm under `@shivaedev`. They are pre-1.0 and change quickly.

- **You want to build an app:** make [your first one](./docs/framework/quickstart.md) in a few minutes.
- **You look for a package:** [How Platform fits together](./docs/framework/README.md) names each one with its job.
- **You want to see it run:** [the website](./examples/website/README.md) is a small app that everybody can write on.
- **You want to change Platform:** read on.

A module's import path is its path inside the package's source folder, such as `@shivaedev/sql/transact.ts`. No package has a root entry or re-exports another one, so a bundler sees only what you use.

## Development

You need the Node version of `.node-version`, any recent pnpm (it takes the pinned version itself), and Docker. A PostgreSQL 18 of your own on port 55432 replaces Docker when `psql` is installed.

```sh
./script/update
pnpm ready
```

`./script/update` installs the dependencies and the pre-commit hook, and prepares the databases. `pnpm ready` runs the static checks: lint, repository rules, changesets and types.

The packages run from their sources here, also their commands and the apps in [`examples`](./examples), so you build nothing before you try a change.

### Tests

```sh
pnpm --filter @shivaedev/<package> test <paths>
```

Add `--project slow` for `*.slow.spec.ts` files. A PostgreSQL spec skips unless its package's variable names a database:

| Package    | Variable                              | Database                 |
| ---------- | ------------------------------------- | ------------------------ |
| `sql`      | `PLATFORM_SQL_TEST_DATABASE_URL`      | `platform_test_sql`      |
| `jobs`     | `PLATFORM_JOBS_TEST_DATABASE_URL`     | `platform_test_jobs`     |
| `test-sql` | `PLATFORM_TEST_SQL_TEST_DATABASE_URL` | `platform_test_test_sql` |

```sh
PLATFORM_SQL_TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/platform_test_sql pnpm --filter @shivaedev/sql test src/namedRows.spec.ts
```

`pnpm test` runs all packages and sets the variables itself. `pnpm test --workspace --changed=origin/main` runs what your branch can break, dependants and the tests of `script/` included.

`pnpm db:setup` makes databases that are missing and never empties one. `DATABASE_URL` and `TEST_DATABASE_URL` in `.env.local` name another local server.

### Heavy runs

`build`, `typecheck`, `test` and `test:package` take turns with each other and with other repositories on the same machine; a waiting run names the one it waits for. Put `pnpm heavy` in front of any other command that keeps the machine busy. [heavy-lock](./packages/heavy-lock/README.md) explains how.

### Cloud sessions

In a Claude Code cloud session, `.claude/hooks/session-start.sh` installs Node and PostgreSQL in the versions that this repository names, starts PostgreSQL, runs `./script/update` and lets Playwright open the Chromium of the image. There is no Docker, so the specs that need it skip. One `quality` spec, "the commit check puts every working copy back when the staged content cannot be checked out", fails there because Claude Code's own `git` runs no filter programs; CI runs it.

### CI

A pull request runs the static checks and the tests that its imports reach. The merge queue runs every test and the packed checks, on the commit that becomes main, so nothing runs on main afterwards.

- **A test failed in the queue that your pull request did not run:** it probably opens files by their path, which imports cannot show. Add its folder to the table in `script/test/related.ts`.
- **A test failed once and passed on the rerun:** the shard stays green and lists it in its summary. The PostgreSQL log of that shard, and of a failed one, is its artifact `postgres-log-<shard>` for a week.
- **Packed consumers failed:** `pnpm test:package` repeats it here. It packs every package and installs each one as an app would, checks its files and types, and runs its commands. `pnpm typecheck` already finds a fixture in `script/package-check/fixtures` that uses a removed export.
- **Packed starter failed:** it makes a new app from the packed packages and runs that app's own checks. [Check a generated app](./examples/starter/README.md#check-a-generated-app) repeats it, and [the release page](./docs/releases.md#which-versions-a-new-app-is-tested-with) says which versions it takes.

[Changes and releases](./docs/releases.md) covers changesets, new packages and publishing.
