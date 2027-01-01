# @shivaedev/identity

This package answers "who is calling, and may they?" for every RPC request. Shared contracts declare the requirement with middleware tags, the server resolves a session through a provider and an origin policy, and operations read a typed caller. Better Auth is the supported provider and lives behind `server/better-auth/adapters/`.

The ideal is that a missing check cannot compile: a handler that reads `Identity` only builds when its contract declares the middleware, and a refusal that the contract does not declare never reaches the client. When goals conflict, refusing an unauthenticated or untrusted request comes first, then keeping the shared declarations browser-safe and the core free of optional peers, then the provider's own behaviour over a wrapper of ours, then convenience.

Whatever ends a person's access, such as a new password, has to end all of it: sessions, connected clients, personal tokens, copy links and the phones that get notifications. A new thing that outlives a session joins `server/better-auth/accessEnds.ts`.

The application host, its routes and its database belong to the server package, and the screens to account and admin. [docs/own-host.md](docs/own-host.md) says what a server around the operations must do and which headers can be forged.
