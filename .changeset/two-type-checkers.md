---
"@shivaedev/create-app": patch
---

### Changed

- `@shivaedev/create-app`: `pnpm typecheck` in a new app runs `tsc` with two type checkers instead of four, which uses about half the processor time and a third less memory on a large app. In an existing app, add `--checkers 2` to the `typecheck` script.
