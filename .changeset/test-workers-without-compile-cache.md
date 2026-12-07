---
"@shivaedev/quality": minor
---

### Fixed

- `testProjects` no longer preloads Node's compile cache into every test worker. Vitest flushes that cache synchronously when it stops a worker, before the worker answers, and with an empty cache the flush serializes code for every module the file loaded. In a fresh app that took the first DOM workers several seconds each, past Vitest's ten-second teardown budget on a busy CI runner, which reported `Timeout terminating forks worker`.

### Breaking

- `@shivaedev/quality/adapters/compileCache.config.ts` is removed. A project that passed it to Vitest's `execArgv` itself drops that entry.
