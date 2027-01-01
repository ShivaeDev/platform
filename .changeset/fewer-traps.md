---
"@shivaedev/build": patch
"@shivaedev/identity": minor
"@shivaedev/server": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/server`: The `seed` of `main.ts` runs with everything that the app's modules bring, so demo data is made with the app's own commands.
- `@shivaedev/test-kits`: The `user` of `host.signedIn` has the role and the permissions of the person, so `aiClient` answers a tool that asks for a permission.

### Breaking

- `@shivaedev/identity`: `defineSeed` takes its database from `main.ts seed` and opens none itself. An app that gives its `seed` to `appCommands` changes nothing, and can delete the services that it provided to `run` by hand.

### Fixed

- `@shivaedev/build`: `pnpm generate` refuses an exported registration of a mail queue without `satisfies AppModule`, which it left out without a word.
- `@shivaedev/test-kits`: `host.timePasses` also runs the schedules and jobs that came due in the story's worker.
