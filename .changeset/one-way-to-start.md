---
"@shivaedev/server": minor
---

### Breaking

- `appHost` is gone, and so is an app without accounts. Start with `webHost` and return the `sessions` of `betterAuthMount` from `web`. The option `policy: "loopback"` has no successor.
- `@effect/platform-node` and `@effect/sql-pg` are required peers. A generated app has both.
