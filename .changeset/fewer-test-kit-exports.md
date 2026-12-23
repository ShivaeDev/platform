---
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/test-kits`: `storedProviderAccounts` is gone. Read the rows of Better Auth's `account` table with the story's `SqlClient` instead: ``sql`select "providerId", "accessToken" is not null as "hasAccessToken" from "account" where "userId" = ${userId}` ``.
- `@shivaedev/test-kits`: `liveChannel` is no longer exported, because `liveHost` makes a channel of its own for each host. To share one between hosts, pass each of them the same `channel`: `Layer.fresh(liveServerLayer.pipe(Layer.provideMerge(Reactivity.layer)))`, with `liveServerLayer` from `@shivaedev/contract/live-server/layer.ts`.
