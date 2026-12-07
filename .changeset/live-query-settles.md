---
"@shivaedev/contract": minor
"@shivaedev/test-kits": patch
---

### Added

- `@shivaedev/contract`: `@shivaedev/contract/liveGroup.ts` exports `LiveGroup<R>`, a compile-time check that every query in a group has its contract's `$changes` stream, and `validateLiveGroup(group)`, which dies naming each contract whose queries lack it.

### Fixed

- `@shivaedev/contract`: A live query whose subscription fails with a transport error or a defect before its first result now settles with that failure, so its route loader reaches the route's error screen instead of loading forever. The subscription keeps retrying, a later result replaces the failure, and a query that already has a value still keeps it while it reconnects. Retry on the failure reconnects at once and keeps the failure waiting until the server answers, so the route loads when it does.
- `@shivaedev/contract`: A bound live query whose client runtime cannot start, such as one whose protocol Layer fails while building, settles as a failure with that cause instead of staying `Initial` with `waiting: true` forever.
- `@shivaedev/test-kits`: `layerLiveMemoryProtocol` rejects `Contract.application`, and any group whose queries lack their `$changes` stream, at compile time; an untyped call makes each mounted query fail with a defect naming those contracts instead of hanging silently. Pass the contract or a merge of contracts.
