---
"@shivaedev/quality": patch
---

### Changed

- `tests/story-specs` reports the first test in a file instead of a `vi.mock` above it, and no longer reports a file only because it calls `kit.trait(...)` or `Array.from("text", callback)`. In a `.unit` file it points to the line that uses a clock or a mock instead of its import.
- `tests/story-engine` recognizes a service, `story.engine` and a constructor by the names a story writes, such as `yield* Orders`, `story.engine` and `makeOrders()`. It no longer follows them through a local alias or a destructured `engine`, and it reports `new` only for classes of engine libraries such as `new PgBoss()`. A verb that a story takes but never uses counts as used; Biome reports the unused name.

### Fixed

- `tests/story-engine` no longer fails on a class whose base the compiler cannot read, and no longer takes an error class of Effect such as `new Migrator.MigrationError(...)` for a constructor.
