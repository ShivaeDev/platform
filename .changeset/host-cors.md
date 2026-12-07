---
"@shivaedev/server": minor
---

### Breaking

- `appHost` answers CORS for everything it serves, from identity's `trustedOrigins` on `SessionPolicy.origin`, and an application route no longer declares its own. A listed origin receives its exact value with credentials on application routes, `fetchRoute` handlers, mounted package routes such as webhooks and host routes such as `/health`. Its preflight is answered without running the handler, for every method and the headers it asks for, so a route registered only for `GET` needs no `OPTIONS` route. Every other origin's preflight receives 403, as on `/rpc` and `/api/auth`, and its actual request reaches the handler with no CORS headers. `trustedOriginsCors` is removed before its first release. To migrate, delete `HttpMiddleware.cors` and `trustedOriginsCors` from application routes, including an existing API mounted at `/rpc` without a group, and list each browser origin that calls them in identity's `trustedOrigins`. A route that served public CORS to any origin, such as `allowedOrigins: ["*"]`, now answers only those origins.
