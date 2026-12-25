---
"@shivaedev/quality": patch
---

### Changed

- `nesting/max-depth` also names a constant to extract, for deeply indented data such as an expected row of a test.

### Fixed

- `tests/story-specs` accepts a `.unit` test that runs an Effect itself, such as `Effect.runSync(total(lines))`, as long as the Effect needs no service, clock, configuration or randomness.
- `tests/spec-helpers` accepts a helper that only reads state: `store.getState().orders`, `findLast`, and a call to another such helper declared above it.
- `tests/wait-on-events` accepts Vitest's fake timers in a story kit, for an engine that reads the timers of JavaScript. A spec that moves them is still refused.
