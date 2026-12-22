---
"@shivaedev/create-app": patch
"@shivaedev/identity": patch
"@shivaedev/sql": minor
---

### Added

- `@shivaedev/sql`: `PostgresServices` in `postgresLayer.ts` names the services that `postgresLayer` provides.

### Changed

- `@shivaedev/create-app`: Generated apps typecheck with TypeScript 7.1.2. Their `minimumReleaseAgeExclude` also lists `typescript` and its platform packages, so an install accepts the pinned release while it is only days old.

### Fixed

- `@shivaedev/identity`: The declaration of `defineSeed` no longer names `@effect/sql-pg`, which identity does not depend on. In an install where that package did not resolve from identity, the compiler read the services a seed still needs as `any` and refused to run the seed.
