---
"@shivaedev/quality": minor
---

### Added

- `tests/grouped-outcomes` reports a row of `outcomes` that wraps a value or a plain function in an Effect, such as `() => Effect.succeed(report)`, and names what to write instead.
- `tests/grouped-outcomes` reports an expected value that a condition chooses, in `outcomes` rows and in `expect` matchers. Write the expected value beside the input of each case.
