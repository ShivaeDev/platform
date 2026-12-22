---
"@shivaedev/identity": minor
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/identity`: An open stream always checks its session again every 30 seconds, which was the default. `streamRevalidationInterval` is gone from `SessionPolicy` and `localOwner`, and `makeSocketSession()` and `revalidateSession(check)` take no interval. Delete the setting and the argument.
- `@shivaedev/server`: An open RPC socket always checks its session again every 30 seconds. Delete `streamRevalidationInterval` from the session policy you give the host.
