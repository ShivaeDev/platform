---
"@shivaedev/identity": patch
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/test-kits`: A test that starts your app with `startedHost` fails when a column points at a person and deleting their account would not reach it. It names the column and the repair. Until now only an app with a story of its own for this learned of it, so delete that story.
- `@shivaedev/test-kits`: `appTestDatabase` fails when your migrations lack a column that the sign-in needs.

### Changed

- `@shivaedev/identity`: `BetterAuthSchemaDrift` names the command that writes the missing migration.
