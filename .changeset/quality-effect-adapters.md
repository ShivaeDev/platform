---
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: `scanned` and `findingsIn` moved from `@shivaedev/quality/testing/adapters/imports.ts` to `@shivaedev/quality/testing/scanned.ts` and return Effects instead of Promises. A kit yields them directly: replace `yield* Effect.promise(() => scanned(root))` with `yield* scanned(root)`. `findingsIn` dies on rejected options and fails with the rule's own failure.
- `@shivaedev/quality`: `configureRegistered` from `@shivaedev/quality/adapters/rule.ts` returns an Effect that fails with what the rule's options validation rejected with. Replace `Effect.promise(() => configureRegistered(rule, options))` with `Effect.orDie(configureRegistered(rule, options))`.
- `@shivaedev/quality`: `@shivaedev/quality/testing/adapters/run.ts` is removed. Yield the rule's check inside the story kit, which provides its services, instead of running it to a Promise.
- `@shivaedev/quality`: `linkWorkspace` moved from `@shivaedev/quality/testing/adapters/imports.ts` to `@shivaedev/quality/testing/adapters/linkWorkspace.ts`; update the import path.
