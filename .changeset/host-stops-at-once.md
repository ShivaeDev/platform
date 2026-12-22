---
"@shivaedev/server": minor
---

### Fixed

- A host that stops while it is still sending an answer closes that connection as soon as the answer is out. It used to wait until the visitor left or Node's keep-alive limit passed, up to about six seconds on a deploy or restart.

### Breaking

- `nodeHttpServer` moved out of `adapters/`. Import it from `@shivaedev/server/nodeHttpServer.ts` instead of `@shivaedev/server/adapters/nodeHttpServer.ts`.
