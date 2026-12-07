---
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: `domNavigate(url?)` from `server/adapters/domNavigate.ts` returns an Effect instead of a Promise. Replace `Effect.promise(() => domNavigate(url))` with `domNavigate(url)`, and `await domNavigate(url)` inside `Effect.promise` with `yield* domNavigate(url)`. Without a URL it loads the location the window has when the Effect runs, so it can follow a step that moved the location.
- `@shivaedev/test-story`: The internal adapters `visitHttp`, `installOutbound` and `fakeHttpSend` return Effects. `visitHttp` no longer takes an `AbortSignal`, because the Effect supplies its own interruption signal; `fakeHttpSend`'s Promise form is now `fakeHttpRespond`.
