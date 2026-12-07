---
"@shivaedev/contract": minor
"@shivaedev/react": minor
---

### Added

- `@shivaedev/contract`: a query declared with `rejections` may list in `transient` those of its own rejections that a second read can change, such as an outside service the server could not reach. Its live query then reads again on its own on the capped backoff and at once on resume, as it does for `ServiceUnavailable`. `readsAgain(error, transient)` and `transientRejections(query)` from `@shivaedev/contract/transientRejections.ts` expose the same choice.
- `@shivaedev/react`: a route whose first load fails with a rejection its query declared `transient` offers Retry and loads on its own once the query answers. A loaded query's refresh notice offers Retry for it, and a `QueryView`'s failure goes once the live query reads again.
