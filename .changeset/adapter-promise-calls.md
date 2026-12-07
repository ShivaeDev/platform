---
"@shivaedev/quality": minor
"@shivaedev/react": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/quality`: `effect/boundary`'s typed half reports a call outside `adapters/` and `test-support/` to a function that an `adapters/` module declares returning a Promise. Return an Effect from the adapter (`Effect.tryPromise` with a typed failure, or `Effect.promise` for a defect) so callers `yield*` it. A call returned straight to a callback whose type an installed library or an adapter declares, such as a Vitest test body, is accepted, and so is a return type that is a Promise in only some members, such as React's `ReactNode`.
- `@shivaedev/test-story`: `@shivaedev/test-story/client/adapters/react.ts` exports `renderScoped`, which renders a node in the current Scope and unmounts it when the Scope closes.

### Changed

- `@shivaedev/test-story`: `fakeHttpControls` exposes a route's hold as `holdEntry` instead of a Promise-returning `pause`; the fake HTTP adapter pauses on it itself.

### Breaking

- `@shivaedev/react`: `@shivaedev/react/adapters/sessionRecheck.ts` moved to `@shivaedev/react/sessionRecheck.ts`, and its `recheckUnauthorized` returns `void` instead of a `Promise<void>`, because the session recheck it starts is synchronous. Update the import path and drop any `await` on the call.
