---
"@shivaedev/build": minor
"@shivaedev/identity": patch
"@shivaedev/quality": patch
"@shivaedev/server": minor
---

### Added

- `@shivaedev/build`: `pnpm dev` applies a new migration when you save it and restarts the app once, after the client is generated. A migration that fails says so in the terminal and the app keeps running as it was.

### Fixed

- `@shivaedev/identity`: `defineSeed` runs in a new app without `PUBLIC_URL`. It writes only to a local database, so it is always a development process.
- `@shivaedev/quality`: `imports/manifest` accepts a development dependency in a file that only the `dev` script starts, such as `src/server/dev.ts`.

### Breaking

- `@shivaedev/build`: `appViteConfig` and `appTestConfig` no longer take a list of export conditions. Delete the `[]`: `appViteConfig([tailwindcss(), react()], ["/health"])` and `appTestConfig({ maxWorkers: 4 })`.
- `@shivaedev/server`: `runDevelopment` moved to `@shivaedev/build/adapters/runDevelopment.ts`, and it prepares and migrates the databases itself. In `src/server/dev.ts`, change the import, delete `conditions` if you pass it, and add `setup: "src/server/setup-database.ts"` and `migrate: "src/server/migrate.ts"`. In `package.json`, let `dev` be only `node --env-file-if-exists=.env.local src/server/dev.ts`.
