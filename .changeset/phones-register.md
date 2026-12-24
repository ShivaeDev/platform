---
"@shivaedev/push": minor
"@shivaedev/native": minor
"@shivaedev/react": minor
---

### Breaking

- `@shivaedev/push`: `definePush` returns `registration` in place of `producerLayer`, `workerLayer` and `worker`. Export it `satisfies AppModule` from any source file, and delete push from your own module's `services` and `workers`, together with your `pushTransportLayer()`. A story puts the `layer` of `pushPhones()` into the app's `replacements`.
- `@shivaedev/push`: `pushMigration` is gone, because `registration` makes the tables. In a migration that has run, replace the import with the statements it ran, which are the two `create table` and two `create index` of `pushTables` without `if not exists`. Delete a migration that has not run anywhere.

### Added

- `@shivaedev/native`: `phonesModule` from `@shivaedev/native/client/phonesModule.ts`, listed in your client modules, registers the phone for whoever is signed in and forgets it when they sign out. Delete your own commands and components for this.
- `@shivaedev/react`: A client module can name `beforeSignOut`, which `useSignOut` runs while the person is still signed in.
