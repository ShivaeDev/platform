---
"@shivaedev/quality": minor
---

### Added

- `makeRuleStory` tests a custom rule with one example project: `repositoryShows` takes files whose reported lines end in `// reported`, and `marked()` returns them with the marks that the rule earned.

### Breaking

- `tests/wait-on-events` reports a sleep that ends in `Effect.fail` or `Effect.die`. Bound the wait with `Effect.timeout` or `Effect.timeoutOrElse` instead.
- A `test/` folder beside `src/` is no longer an accepted home for tests. Move a test beside the file it covers and a helper into `test-support/`, and declare a folder of tests that cover several packages in the `suites` option of `tests/follow` and `tests/colocated`.

### Changed

- `tests/wait-on-events` and `tests/adapter-only-fakes` recognize calls by the names Effect and Vitest give them, such as `Effect.sleep` and `vi.mock`. They no longer look for `vi.doMock`, `withImplementation`, `scheduler.wait`, `process.hrtime` or renamed imports of `vi`, `Effect` and `Layer`.
