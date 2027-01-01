---
"@shivaedev/contract": minor
"@shivaedev/server": minor
"@shivaedev/errors": patch
"@shivaedev/identity": patch
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/contract`: Remove `prependMiddleware.ts` and `guardCommands`. A host that you compose yourself gets its guarded operations from `servedGroup` of `@shivaedev/server/servedGroup.ts`.
- `@shivaedev/server`: `servedGroup(group)` returns the group itself and no Effect, `servedGuards(websocket)` returns the Layer of its guards, and `countOperations` is gone because `servedGroup` does its work.
- `@shivaedev/test-kits`: `liveHost` of `contract/liveMemoryProtocol.ts` returns the group and its handlers and no Effect. Where a test kit wrote `Layer.unwrap(Effect.map(liveHost(…), (host) => …))`, it writes `const host = liveHost(…)`.

### Changed

- `@shivaedev/server`: A host starts faster, because it prepares its operations once instead of eight times.
- `@shivaedev/errors`: A host with many operations and sensitive names works out faster what its logs mask.
- `@shivaedev/identity`: A host starts faster, because each sign-in address takes only its own HTTP methods. Another method gets the same answer as before.
- `@shivaedev/test-kits`: `startedHost` checks once in each test worker that an account can be deleted, instead of at the start of every story.
