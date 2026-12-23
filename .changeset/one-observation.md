---
"@shivaedev/changes": minor
"@shivaedev/sql": minor
---

### Breaking

- `@shivaedev/changes`: an observer of a channel gets the list of published changes, and no event any more. `capture.ts` with `makeCapture` is gone; use `expectPublished` from `@shivaedev/test-kits/sql/testing.ts`, or an observer of your own.
- `@shivaedev/sql`: a `ChangeObserver` gets the list of published keys. Replace `(event) => (event._tag === "Published" ? look(event.changes) : Effect.void)` with `(keys) => look(keys)`. It no longer hears of changes that are recorded or rolled back.
