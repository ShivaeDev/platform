---
"@shivaedev/test-story": minor
"@shivaedev/quality": patch
---

### Added

- `@shivaedev/test-story`: a row of `outcomes` takes a value that the story already holds: `["bob's answer", answer, "unauthorized"]`. A function in that place is still a readout that runs when its row starts. `() => Effect.succeed(value)` keeps working; replace it when you touch the story.

### Changed

- `@shivaedev/quality`: `tests/grouped-outcomes` names the plain value in its advice.
