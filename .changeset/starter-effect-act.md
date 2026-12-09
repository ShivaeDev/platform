---
"@shivaedev/create-app": patch
---

### Changed

- `@shivaedev/create-app`: Generated apps' notes kits run an Effect inside React's `act` with test-story's `act(effect)` instead of `reactAct` around `Effect.runPromise`, so a kit has one pattern per job: `act(effect)` for an Effect and `reactAct` for a plain callback.
