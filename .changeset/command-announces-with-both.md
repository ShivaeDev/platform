---
"@shivaedev/server": minor
---

### Breaking

- `SESSION_LOOKUP_TIMEOUT` is no longer exported from `@shivaedev/server/prerenderedPages.ts`. The welcome page still waits one second for the session store.

### Changed

- `publishCommand` announces what a command changed only where the host provides both `Reactivity` and `LiveServer`. Before, `Reactivity` alone was enough. Every host that `appHost` builds provides both or neither.
