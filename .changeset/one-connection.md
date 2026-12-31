---
"@shivaedev/contract": minor
"@shivaedev/client": patch
"@shivaedev/react": patch
---

### Breaking

- `@shivaedev/contract`: An app has one connection, so what belongs to it sits on the client that `makeClient` returns, not on each contract's operations. `LiveConnection`, `composeBindings` and `liveBindings` are gone. To keep the connection open, mount the client's `runtime`. To open a new one for a session that changed, call `renewConnection(client, registry)`. To say whose connection it is, set `socketIdentity`, which moved to `@shivaedev/contract/socketIdentity`. For the state of the connection, read `clientActivity(client).connectionStatus`.

### Changed

- `@shivaedev/react`: When the session is asked for again, the page opens its new connection once, not once for each contract.
- `@shivaedev/client`: On Effect UI, the page opens its new connection once when the session is asked for again, not once for each contract.
