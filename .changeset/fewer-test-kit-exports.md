---
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/test-kits`: `storedProviderAccounts` is gone. Ask your own Better Auth instance in the story kit instead: `const { internalAdapter } = yield* Effect.promise(() => auth.$context)`, then `yield* Effect.promise(() => internalAdapter.findAccounts(userId))`. Return from each account only what the story checks, such as `Boolean(account.accessToken)`, so that no token reaches the test output.
- `@shivaedev/test-kits`: `liveChannel` is no longer exported, because `liveHost` makes a channel of its own for each host. To share one between hosts, pass each of them the same `channel`: `Layer.fresh(liveServerLayer.pipe(Layer.provideMerge(Reactivity.layer)))`, with `liveServerLayer` from `@shivaedev/contract/live-server/layer.ts`.
