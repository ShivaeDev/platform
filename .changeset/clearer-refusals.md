---
"@shivaedev/build": patch
"@shivaedev/sql": patch
---

### Changed

- `@shivaedev/build`: `pnpm generate` says to read a setting with `Effect.orDie` when an operation can fail with `ConfigError`.
- `@shivaedev/sql`: A migration that the database knows under another name says that the database belongs to another app or branch, and how to give this one its own.
