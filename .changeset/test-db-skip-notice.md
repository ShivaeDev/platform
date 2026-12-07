---
"@shivaedev/test-story": minor
"@shivaedev/test-sql": minor
---

### Added

- `@shivaedev/test-story`: A story kit's `runIf` also takes a requirement `{ configured, requirement }`, such as the result of `postgresTestUrl(name)`. When it is unmet, the kit skips its stories and prints one line per kit, such as `app skipped: set TEST_DATABASE_URL to run it against PostgreSQL`. Pass the whole result, `runIf: postgresTestUrl("TEST_DATABASE_URL")`, instead of its `configured` boolean to get the notice; a boolean still skips silently.
- `@shivaedev/test-sql`: `postgresTestUrl(name)` returns a `requirement` that names the variable to set.

### Changed

- `@shivaedev/test-sql`: When `CI` is set, a missing PostgreSQL test URL now fails collection with `PostgreSQL kit not run in CI: set <NAME> to run it against PostgreSQL. CI never skips it, because a skipped test proves nothing.`, the same instruction the local notice gives, instead of `CI requires <NAME>; skipped PostgreSQL tests prove nothing.`
