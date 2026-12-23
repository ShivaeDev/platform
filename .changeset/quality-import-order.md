---
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: The Biome preset turns on `useImportExtensions`, `useImportsFirst` and `noRestrictedDependencies`. A relative import names its file with the extension, imports stand above all other code, and a dependency that Node or a smaller package replaces, such as `rimraf`, is a finding that names the replacement.

### Breaking

- `@shivaedev/quality`: The rule `boundaries/http-status` is gone. It reported `response.status === 404` and passed the same check on a destructured `status`, so it asked for exceptions without keeping statuses out of domain code. Delete every exception and baseline entry that names it.
