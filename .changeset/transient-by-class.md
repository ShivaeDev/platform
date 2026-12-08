---
"@shivaedev/build": minor
"@shivaedev/errors": minor
"@shivaedev/contract": minor
"@shivaedev/react": minor
---

### Added

- `@shivaedev/errors`: an error class marks itself transient with a `get isTransient(): true` getter, as `AuthUnavailable`, `ServiceUnavailable` and `TooManyRequests` now do, and `isTransientFailure(value)` reads that mark, so an application's own rejection that a second read can change is transient everywhere it appears.
- `@shivaedev/contract`: a live query whose failure's class is marked transient reads again on its own on the capped backoff and at once on resume, as it does for `ServiceUnavailable`.
- `@shivaedev/react`: a route whose first load fails with a rejection whose class is marked transient offers Retry and loads on its own once the query answers; a loaded query's refresh notice offers Retry for it, and a `QueryView`'s failure goes once the live query reads again.

### Breaking

- `@shivaedev/errors`: `TransientFailure` is the interface `{ readonly isTransient: true }` instead of the union of `AuthUnavailable`, `ServiceUnavailable` and `TooManyRequests`, and `isTransientFailure` accepts any value carrying that mark instead of instances of those three classes. To make an application's rejection transient, mark the error class instead of listing its tag: `class ReportSyncing extends Schema.TaggedError<ReportSyncing>()("ReportSyncing", { message: Schema.String }) { get isTransient(): true { return true; } }`.
- `@shivaedev/contract`: a query no longer lists `transient` rejection tags, in a declaration or a `run` query, and its wire entry and `clientContract` query carry none; `readsAgain`, `transientRejections` and `@shivaedev/contract/transientRejections.ts` are gone, as is `live`'s `transient` option. Mark the error class instead of listing its tag.
- `@shivaedev/build`: the generator no longer writes a query's `transient` tags into its wire entry; mark the error class instead of listing its tag.
- `@shivaedev/react`: a `queryRoute` failure handler can no longer be `{ retry: true, show }`; mark the error class instead, and the route offers Retry for it.
