---
"@shivaedev/vitest-rerun": minor
---

### Breaking

- A run writes two reports: `tests.junit.xml`, and `flaky-tests.json` when a test needed a rerun. `tests.json` and the reports of each attempt, `tests.attempt-<n>.json` and `tests.attempt-<n>.junit.xml`, are gone. Read `tests.junit.xml` instead; `flaky-tests.json` holds the message and the duration of each failed attempt.
- `vitest-rerun` no longer moves `coverage.thresholds` to the merged coverage. Vitest checks them after each attempt, so a rerun that covers little misses them; remove them from the Vitest config.
- A `retry` on a test or suite no longer fails the run. Vitest then repeats the test in the same worker, and nothing records it. Quality's `tests/global-retries` reports such a `retry`; remove it.
- `--exclude`, `--typecheck.only`, `--standalone`, `--clearCache`, `--listTags` and `--mergeReports` get no treatment of their own. Set `exclude` and `typecheck` in the Vitest config, and call `vitest` itself for a mode that runs no tests.

### Added

- A `beforeAll` or `afterAll` that failed and then passed on a rerun prints a `- Flaky:` line that names its file and `hook failure`, and the line goes to the GitHub Actions job summary. Such a recovery used to leave no trace.
