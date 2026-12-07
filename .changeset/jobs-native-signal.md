---
"@shivaedev/jobs": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/jobs`: `queueSignal` from `@shivaedev/jobs/server/queueSignal.ts` is now an Effect that builds the signal on a replaying `PubSub`, instead of a function that returns one. Replace `queueSignal()` with `yield* queueSignal`, and call `changedUnsafe()` where you called `changed()`: it still publishes synchronously, so it can run inside a library callback. `revision` and `waitForChange` are unchanged.
- `@shivaedev/test-kits`: `@shivaedev/test-kits/jobs/queueSignal.ts` is removed; import `queueSignal` from `@shivaedev/jobs/server/queueSignal.ts`. `testingSignal` from `@shivaedev/test-kits/jobs/testingSignal.ts` is now an Effect: replace `testingSignal()` with `yield* testingSignal`.
