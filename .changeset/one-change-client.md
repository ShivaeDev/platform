---
"@shivaedev/sql": minor
---

### Breaking

- `postgresChanges` no longer takes `listenerClient`. It listens through `client`, so give that pool at least two connections and point it at PostgreSQL directly or through a session-mode pooler.
