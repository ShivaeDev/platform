---
"@shivaedev/create-app": patch
"@shivaedev/platform": patch
"@shivaedev/quality": patch
"@shivaedev/vitest-rerun": patch
---

### Changed

- `@shivaedev/quality`: `quality ci`, which `pnpm ready` runs, starts the tests only once the lint, the types, the build and the peers pass. The tests are the slowest part, and after the repair they had to run again.
- `@shivaedev/vitest-rerun`: A failed run outside CI ends with the command that repeats only the test files that failed.
- `@shivaedev/create-app`: The `AGENTS.md` of an app says to run no tests before an update, because CI has tested the last commit. So does the README of `@shivaedev/platform`.
