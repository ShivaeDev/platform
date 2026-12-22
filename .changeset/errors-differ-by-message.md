---
"@shivaedev/quality": patch
---

### Fixed

- `@shivaedev/quality`: A test configured by `testProjects()` or `appTestConfig()` now fails when an Effect error has another `message` or `cause` than expected, or when a `Redacted` holds another value. Before, `toEqual`, `toStrictEqual`, `toMatchObject` and `outcomes` found two such values equal, because Vitest compares what can be iterated by its enumerable fields, and an Effect error can be iterated. Some of your tests may turn red after this update. Each of them expected a value that your code never gave: correct the expectation, or the code when the expectation was right. An expected error without a `cause` still matches one that has a cause. A Vitest config that builds its projects without `testProjects()` gets the comparison when each project lists `fileURLToPath(import.meta.resolve("@shivaedev/quality/adapters/equalityTesters.config.ts"))` in its `setupFiles`.
