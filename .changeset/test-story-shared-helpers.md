---
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: `withControlledDate(effect, now?)` in `server/adapters/withControlledDate.ts` points JavaScript `Date` at the story's Clock while the wrapped effect runs, for libraries that read dates outside Effect. `spanRecorder` gains an `attributeValues()` readout.
