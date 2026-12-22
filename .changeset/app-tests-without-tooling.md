---
"@shivaedev/build": minor
"@shivaedev/create-app": minor
"@shivaedev/quality": patch
"@shivaedev/test-sql": minor
---

### Breaking

- `@shivaedev/test-sql`: `postgresTestUrl(name)` refuses the address of a database on another machine, however the tests were started. Point the variable at a database on `localhost` or `127.0.0.1`, port 55432 or 5432.

### Added

- `@shivaedev/build`: `appTestConfig()` reads `.env.local`, so `pnpm vitest` and an editor test with the same settings as the test script. A variable that is already set wins.

### Changed

- `@shivaedev/create-app`: A new app has no `tooling/` folder. Its scripts call `heavy-lock -- vitest-rerun`, `heavy-lock -- tsc --noEmit` and `heavy-lock -- sh -c '…'` directly. An existing app can do the same and delete its `tooling/heavy.ts` and `tooling/test.ts`.

### Fixed

- `@shivaedev/quality`: `code/unused` no longer reports a package whose command a script runs behind `heavy-lock`.
