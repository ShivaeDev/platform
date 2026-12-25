---
"@shivaedev/create-app": minor
"@shivaedev/quality": patch
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: `storyRuntime` from `client/storyRuntime.ts` is an atom runtime on the story's clock. Pass it to `clientApp` or `makeClient` as `runtime`.

### Changed

- `@shivaedev/create-app`: `update` runs `pnpm skills:sync`, so lint no longer fails until you do.
- `@shivaedev/create-app`: The browser tab and the mails of a new app carry the app's name. They said "Notes".
- `@shivaedev/create-app`: `create-app resource` says to shape the table before `pnpm dev` applies it.
- `@shivaedev/create-app`: The README says how the test kit of a module moves when it no longer compiles after an update.

### Fixed

- `@shivaedev/create-app`: `update` never deletes a migration. It deleted `0005_auth_email_limits.ts`, and the next migration took its number, which every database that had run the old one refused. It now keeps the file and puts the SQL in place of the import. An app that has already lost the file puts it back from Git, with the SQL from the 0.11.0 notes of `@shivaedev/rate-limit`.
- `@shivaedev/create-app`: The pages in the stories of a new app run on the story's clock, so `TestClock.adjust` reaches the retry of a query. An existing app gets this with its update.
- `@shivaedev/quality`: Lint accepts `Effect.forEach` inside a `pipe`. It took it for the `forEach` of an array.
