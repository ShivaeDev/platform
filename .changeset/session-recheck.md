---
"@shivaedev/identity": minor
"@shivaedev/server": patch
---

### Breaking

- An open socket or stream always checks its session again every 30 seconds. `streamRevalidationInterval` is gone from `SessionPolicy` and from the settings of `localOwner`, and `makeSocketSession()` and `revalidateSession(check)` take no interval. Delete the setting and the argument; 30 seconds was the default before.
