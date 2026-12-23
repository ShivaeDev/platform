---
"@shivaedev/contract": minor
"@shivaedev/test-kits": patch
"@shivaedev/test-story": patch
---

### Breaking

- `@shivaedev/contract`: a bound query's options take only `subject`. `headers` and `serializationKey` are gone; put what the server needs into the query's payload.
- `@shivaedev/contract`: live updates can no longer be paused. A `LiveStatus` has no `needsResync` and no `pending`, `LiveBound` carries no `paused`, and a status built by hand drops both fields.
- `@shivaedev/contract`: `makeLiveServer` and `LiveServer.stream` are gone. Provide `liveServerLayer` and call `subscribe` from `@shivaedev/contract/live-server/subscribe.ts` for query results, or `LiveServer.register` for the plain hints.
- `@shivaedev/contract`: a `ClientActivityState` has no `liveHints`; no reader of the state used it.
- `@shivaedev/contract`: `validateLiveGroup` is gone. The type `LiveGroup`, now imported from `@shivaedev/contract/LiveGroup.ts`, refuses a contract that is served without its `$changes` stream.
- `@shivaedev/contract`: the client's own modules `querySignals.ts`, `queryProgress.ts`, `wrapAtom.ts`, `withClientProtocol.ts`, `liveSyncRequest.ts` and `liveHintStream.ts` are gone. Read a query through its atom and `clientActivity`.

### Changed

- `@shivaedev/test-kits`: the in-memory protocol refuses a contract without its `$changes` stream only at compile time.

### Fixed

- `@shivaedev/test-story`: a screen driver with a `clock` also moves the clock to a timer that starts after its wait has run out of timers.
