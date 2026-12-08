---
"@shivaedev/test": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test`: `RunRequirement` (`{ configured, requirement }`) in `@shivaedev/test/types.ts`. A test declared through `it.effect.runIf`, `it.live.runIf` or a fixture's `effectApp.runIf` with an unmet requirement is skipped and writes `<test name> skipped: <requirement>` to stderr.
- `@shivaedev/test-story`: a story declared through `kit.it.runIf` with an unmet requirement is skipped and writes `<story name> skipped: <requirement>` to stderr.

### Breaking

- `@shivaedev/test`: `it.effect.runIf`, `it.live.runIf` and a fixture's `effectApp.runIf` take only a `RunRequirement` that names what is missing; the boolean and `unknown` condition forms are gone. Replace `runIf(condition)` with `runIf({ configured: condition, requirement: "<what to set or do to run it>" })`, or pass a `postgresTestUrl(name)` result from `@shivaedev/test-sql`, which is already a requirement.
- `@shivaedev/test`: `skipIf` is gone from `it.effect`, `it.live` and a fixture's `effectApp`, so an environment skip always names what is missing. Replace `skipIf(condition)` with `runIf({ configured: !condition, requirement: "<what is missing>" })`.
- `@shivaedev/test-story`: the stderr notice adapter `announce` moved from `@shivaedev/test-story/server/adapters/announce.ts` to `@shivaedev/test/adapters/announce.ts`.
- `@shivaedev/test-story`: a story kit's `runIf` option and `kit.it.runIf` take only a requirement `{ configured, requirement }`; a boolean no longer compiles. A kit gated on a PostgreSQL URL passes the whole `postgresTestUrl(name)` result: replace `const { url, configured } = postgresTestUrl("TEST_DATABASE_URL")` and `runIf: configured` (or `runIf: url !== undefined`) with `export const testDatabase = postgresTestUrl("TEST_DATABASE_URL")`, read `testDatabase.url` where you read `url`, and pass `runIf: testDatabase`. A kit that already passes `runIf: testDatabase` with `testDatabase = postgresTestUrl(...)` needs no change. Any other boolean becomes an object that says what to do, such as `runIf: { configured: process.getuid?.() === 0, requirement: "run it as root" }`.
- `@shivaedev/test-story`: `kit.it.skipIf` is gone. Replace `kit.it.skipIf(condition)` with `kit.it.runIf({ configured: !condition, requirement: "<what is missing>" })`.
- `@shivaedev/test-story`: `RunRequirement` moved from `@shivaedev/test-story/server/runCondition.ts` to `@shivaedev/test/types.ts`; import it with `import type { RunRequirement } from "@shivaedev/test/types.ts"`.
- `@shivaedev/test-story`: `RunCondition` (`boolean | RunRequirement`) is deleted from `@shivaedev/test-story/server/runCondition.ts`; use `RunRequirement`.
- `@shivaedev/test-story`: `composedCondition` in `@shivaedev/test-story/server/runCondition.ts` is now `composedRequirement`; it takes `readonly (RunRequirement | undefined)[]` and returns the first unmet requirement or `undefined`. `kitRuns` and `skipNotice` there take `RunRequirement | undefined` instead of `RunCondition | undefined`.
