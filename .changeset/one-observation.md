---
"@shivaedev/changes": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/sql`: a `ChangeObserver` gets the list of published keys, and no event any more.
  - Before: `Effect.provideService(ChangeObserver, (event) => (event._tag === "Published" ? look(event.changes) : Effect.void))`
  - After: `Effect.provideService(ChangeObserver, (keys) => look(keys))`
  - An observer that ignores its argument, such as `() => refresh()`, still compiles, but it is called only when keys are published, and no longer when they are recorded or rolled back.
- `@shivaedev/changes`: the `Observer` of a channel changes in the same way, and the type `Observation` is gone. Nobody can observe recorded or rolled-back changes any more.
- `@shivaedev/changes`: `makeCapture` from `capture.ts` is gone. In a test, `expectPublished` from `@shivaedev/test-kits/sql/testing.ts` checks the published keys.
  - Before: `const capture = yield* makeCapture<unknown>(); yield* save.pipe(Effect.provide(capture.layer(ChangeObserver)));` and then a check of `yield* capture.attempted`
  - After: `yield* save.pipe(expectPublished(keys))`
