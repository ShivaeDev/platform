---
"@shivaedev/server": minor
"@shivaedev/identity": minor
"@shivaedev/quality": minor
---

### Added

- `@shivaedev/quality`: `effect/host-cors` reports every call of `HttpMiddleware.cors`, from `effect/http` or `effect/http/HttpMiddleware`, in any file, so a route cannot answer CORS beside the host. Delete the call and list the origin in identity's `trustedOrigins` or the auth declaration's `nativeOrigins`.

### Breaking

- `@shivaedev/server`: `appHost` answers CORS for everything it serves through one middleware, and an application route no longer declares its own. It covers `/rpc`, `/api/auth`, application routes, `fetchRoute` handlers, mounted package routes such as webhooks and host routes such as `/health`. An origin in identity's `trustedOrigins` on `SessionPolicy.origin` receives its exact value with credentials. An origin in `SessionPolicy.nativeOrigins` receives it without credentials, with `set-auth-token` exposed and the browser's cookie removed from the request. Either origin's preflight is answered without running the handler, for `GET`, `HEAD`, `PUT`, `PATCH`, `POST` and `DELETE` and the headers it asks for, so a route registered only for `GET` needs no `OPTIONS` route; `/rpc` and `/api/auth` now answer with that same list instead of `POST` or `GET, POST` and a fixed header list. Any other foreign origin's preflight receives 403, and its actual request reaches the handler with no CORS headers. A route that served public CORS, such as `allowedOrigins: ["*"]`, now answers only those origins, and an existing API mounted at `/rpc` without a group no longer answers foreign preflights itself. `nativeClientOrigins` from `@shivaedev/server/nativeClientOrigins.ts` and `trustedOriginsCors` are removed. To migrate an application route that answered CORS itself:
  1. Delete `HttpMiddleware.cors`, `trustedOriginsCors` and the route's own origin list.
  2. List each browser origin that calls it in identity's `trustedOrigins`, and each bundled client origin in the auth declaration's `nativeOrigins`.
  3. Serve the route through `routes` as a native `HttpRouter` route or with `fetchRoute`; drop any `OPTIONS` registration that existed only for preflight.
- `@shivaedev/identity`: with `nativeOrigins` declared, the mounted auth route admits a request of any method only over loopback or the host's trusted proxy, the transport `/rpc` admits, and refuses any other with 403. It reads the proxy trust from `HostClientAddress`, which `appHost` provides to every application route. A native client that reached `/api/auth` some other way now receives 403; serve the host behind loopback or set its trusted proxy.
- `@shivaedev/identity`: `HostClientAddress` moved from `@shivaedev/server/HostClientAddress.ts` to `@shivaedev/identity/server/HostClientAddress.ts`, so the auth mount reads the host's proxy trust. Change the import path.
