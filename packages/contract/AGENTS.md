# @shivaedev/contract

You are changing the package that lets a feature declare its queries, commands, expected failures and what they read once. Repeating those declarations in handlers, clients and cache wiring makes them disagree. This package turns them into native Effect RPC definitions and binds them to native AtomRpc.

When goals conflict, they win in this order:

1. **Keep Effect native.** Keep Rpc, RpcGroup, middleware, Streams, AtomRpc and Reactivity visible, with their resource and interruption ownership intact. Do not introduce a second cache or a custom RPC transport.
2. **Declare each boundary once.** Infer payloads, successes, rejections and dependency keys from the feature's schemas. A helper earns its place by removing repeated work in a real consumer.
3. **A notification only says "read this again".** It never carries a value, and the session and the read policy are asked anew before each update. There is no event journal and no replay: when something may have been missed, the server runs the query again. Read [How live updates work](docs/how-live-updates-work.md) before you change a part of it, because it crosses five packages.
4. **Keep the client independent of screens and servers.** Browser-safe declarations, bindings and resume signals belong here; rendering, sessions, authorization and transaction policy belong with their owners.
5. **Prove the boundary you claim.** Compiler checks prove types, native-client tests prove composition, and only real connections prove the transport.
