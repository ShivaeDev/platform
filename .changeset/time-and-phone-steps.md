---
"@shivaedev/test-kits": minor
---

### Added

- `host.timePasses(duration)` of `startedHost` moves the story's clock and keeps everybody who is signed in signed in. It needs `auth`.
- `phoneSteps(engine, story.tell)` from `native/phoneSteps.ts` gives a phone story the verbs `pressesBack`, `opensLink`, `tapsTab`, `closesAndReopens`, `resumes`, `hostPublishes` and `restartsIntoNewPage` with their story lines.

### Fixed

- The cookie of a minted session has no expiry of its own, so a story's browser keeps it when the clock moves by a month.
