---
"@shivaedev/server": minor
---

### Breaking

- `appHost` now types the `SessionPolicy` its `sessions` Layer provides. A host given no `sessions`, including a loopback host or one without a native RPC group, leaves `SessionPolicy` among its Layer's requirements when an application route reads it, for example through `trustedOriginsCors`. Such a host used to typecheck and then fail the request at runtime. To migrate, pass the application's `sessions` Layer to `appHost`, or drop the route's dependency on `SessionPolicy`.
