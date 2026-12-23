---
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/server`: `assets` takes only `root`, and an address that is no file always opens the app. Write `assets: { root: "dist" }` for `assets: { root: "dist", spa: true }`. `index`, `mimeTypes` and `prefix` are gone: name the page `index.html` and serve it at `/`.
- `@shivaedev/server`: what `web` returns takes no `rpcPath`. Calls answer at `/rpc`, where the client sends them, so an API of your own moves to another address.
- `@shivaedev/server`: `appHost` takes no `preflight`. Name it in the app's description, for `webHost` and `workerHost`.
- `@shivaedev/server`: `PLATFORM_TRACE_INDEXED_ATTRIBUTES` and the `indexedAttributes` of `localTracing` are gone. Every attribute is in `data`: `SELECT DISTINCT trace_id FROM spans WHERE data ->> '$.attributes.orderId' = 'order-42'`.
- `@shivaedev/server`: `PLATFORM_TRACE_STORE` is gone. `pnpm dev` writes its traces to `node_modules/.cache/@shivaedev/server/traces.db`.
- `@shivaedev/server`: the types `EffectServices`, `HostPreflight` and `HttpHostFactory` are gone.
