---
"@shivaedev/contract": minor
"@shivaedev/skills": patch
---

### Added

- `@shivaedev/contract`: `clientActivity(client)` counts `resumingQueries`, the mounted queries that a resume reopened and whose answer is still on its way, and `catchUps`, the sync requests that the client sends by itself and the host has not answered yet. The `status` of a live subscription has `resuming`.

### Fixed

- `@shivaedev/contract`: `isClientSettled` and `isClientIdle` wait for both, so a screen driver that takes `activityScreenSignal(clientActivity(client))`, or the `activity()` of `connectionActivity` in `@shivaedev/test-kits`, settles after a resume only once the reopened live queries have answered. Until now a story could end while the host still read for them. Remove a wait of your own after `fakePhone.resumes()` or a browser's resume event.
- `@shivaedev/contract`: a screen that closes at the moment its client settles no longer fails with `AsyncFiberError`.

### Changed

- `@shivaedev/skills`: the story-testing skill says that `settle()` waits for a resume.
