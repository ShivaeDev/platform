---
"@shivaedev/quality": minor
---

### Changed

- The story rules read modules with TypeScript 7 and share its trees with the other rules, which lowers the memory a lint needs.

### Fixed

- `tests/adapter-only-fakes` no longer takes a platform global for owned code when a script of the repository assigns one of its members, such as `Date.now = …`.

### Breaking

- `tests/queue-readouts` is gone. Remove its id from the rule settings and exceptions in `quality.config.ts`.
- `needs` of a local rule no longer accepts `"story-program"`, because nothing outside the built-in rules could read that program. Remove it.
