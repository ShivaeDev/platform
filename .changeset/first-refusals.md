---
"@shivaedev/build": patch
"@shivaedev/create-app": patch
"@shivaedev/form": minor
"@shivaedev/react": patch
---

### Added

- `@shivaedev/form`: `NumberFromInput` and `OptionalNumberFromInput` from `@shivaedev/form/numberFromInput.ts` read the text of a number input. The first refuses a blank, the second reads it as `null`.

### Changed

- `@shivaedev/create-app`: `pnpm typecheck` in a new app runs `generate` first, so it checks the code that your operations have now. An existing app gets this with `"typecheck": "pnpm generate && …"` before its own command.

### Fixed

- `@shivaedev/build`: When `run` fails with an error class of a package, such as Effect's `NoSuchElementError`, `generate` says how to answer it with a failure of your own. It asked to export a class that is not yours.
- `@shivaedev/build`: When `run` returns or fails with `any` or `unknown`, `generate` says to check that the imports behind it exist, which is the usual cause.
- `@shivaedev/react`: `useNow` returns the time of the render. It returned the time of the last tick, so what was saved since then seemed to lie in the future.
