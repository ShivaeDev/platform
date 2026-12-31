---
"@shivaedev/contract": minor
"@shivaedev/identity": minor
"@shivaedev/server": patch
---

### Breaking

- `@shivaedev/contract`: A `$changes` stream follows exactly one query. Bound clients already open one stream for each query, so only a client that calls `$changes` itself with several queries must open several streams. `querySubscription` takes that one reference and leaves the read policy to the query's run.
- `@shivaedev/contract`: `liveServerLayer` is gone. Provide `LiveServer.layer` from `@shivaedev/contract/live-server/service.ts`. `LiveDispatcher`, `LiveHint` in `live.ts`, `compareQueries`, `liveHintQueue` and `resolveQueries` are gone as well, and `LiveServer.register` gives hints that say only why to read again.
- `@shivaedev/identity`: `resolveChanges` takes one query reference instead of a list.

### Changed

- `@shivaedev/contract`: A change asks an open query's read policy once instead of twice.
- `@shivaedev/server`: Opening a live query looks up the session once instead of twice.

### Fixed

- `@shivaedev/contract`: An open list no longer stays refused for good when access ends in the moment between the two policy checks of one update.
