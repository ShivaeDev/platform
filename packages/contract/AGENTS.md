# @shivaedev/contract

You are changing the package that lets a feature declare its queries, commands, expected failures and what they read once. Repeating those declarations in handlers, clients and cache wiring makes them disagree. This package turns them into native Effect RPC definitions and binds them to native AtomRpc. An open query runs again on the server when its data changes, so the query remains the source of the value.

## Which way to lean

When goals conflict, they win in this order:

1. **Keep Effect native.** Return ordinary values and typed failures. Keep Rpc, RpcGroup, middleware, Streams, AtomRpc and Reactivity visible, with their resource and interruption ownership intact.
2. **Declare each boundary once.** Infer payloads, successes, rejections and dependency keys from the feature's schemas. A helper earns its place by removing repeated work in a real consumer, not by offering another way to do the same job.
3. **A notification only says "read this again".** It never carries a value, and the session and the read policy are asked anew before each update. When something may have been missed, the server runs the query again. [How live updates work](docs/how-live-updates-work.md) has the whole path through the five packages; read it before you change a part of it.
4. **Keep the client independent of React and servers.** Browser-safe declarations, shared expected failures, bindings and resume signals belong here; rendering, sessions, authorization and transaction policy belong with their owners.
5. **Prove the boundary you claim.** Compiler checks prove types; native-client tests prove composition; real connections prove the transport. None proves an application's deployment or mobile lifecycle.

Do not introduce a second cache, a custom RPC transport, an event journal or replay.
