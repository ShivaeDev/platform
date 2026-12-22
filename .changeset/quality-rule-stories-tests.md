---
"@shivaedev/quality": minor
---

### Breaking

- `tests/wait-on-events` reports a sleep that ends in `Effect.fail` or `Effect.die`. Bound the wait with `Effect.timeout` or `Effect.timeoutOrElse` instead.

### Changed

- `tests/wait-on-events` and `tests/adapter-only-fakes` recognize calls by the names Effect and Vitest give them, such as `Effect.sleep` and `vi.mock`. They no longer look for `vi.doMock`, `withImplementation`, `scheduler.wait`, `process.hrtime` or renamed imports of `vi`, `Effect` and `Layer`.
