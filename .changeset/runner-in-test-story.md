---
"@shivaedev/quality": patch
"@shivaedev/test-kits": patch
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: The package `@shivaedev/test` is part of this one now and gets no new versions. Import `withLive` from `@shivaedev/test-story/server/withLive.ts`, and `makeEffectIt` from `@shivaedev/test-story/server/runner/adapters/makeEffectIt.ts`. Its own `it` is gone: write a story with a kit, or a plain Vitest test in a `.unit` file.

### Changed

- `@shivaedev/quality`: A test body that is only `Effect.gen` is told to become a story with a kit, because the `it` that took a generator is gone.
- `@shivaedev/test-kits`: It no longer depends on `@shivaedev/test`.
