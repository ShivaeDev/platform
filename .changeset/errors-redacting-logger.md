---
"@shivaedev/errors": minor
"@shivaedev/jobs": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/errors`: `redactingLogger(logger, sensitiveFor?)` in `adapters/redactingLogger.ts` wraps an Effect logger so it receives masked messages, causes and log annotations. The application host and job workers now both log through it.

### Breaking

- `@shivaedev/server`: `redactingDiagnostics` moves from `@shivaedev/server/adapters/redactingDiagnostics.ts` to `@shivaedev/server/redactingDiagnostics.ts`. Update the import path.
- `@shivaedev/jobs`: `workerDiagnostics` moves from `@shivaedev/jobs/server/adapters/workerDiagnostics.ts` to `@shivaedev/jobs/server/workerDiagnostics.ts`. Update the import path; to mask your own logger, use `redactingLogger` from `@shivaedev/errors/adapters/redactingLogger.ts`.
