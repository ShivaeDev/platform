---
"@shivaedev/test-story": minor
---

### Added

- `spanRecorder` from `server/spanRecorder.ts` acquires an in-memory tracer for a story's Scope and gives `names()`, `paths()` and `spansNamed(name)` readouts plus `describeSpan`. Recording stops when the acquiring Scope closes.
