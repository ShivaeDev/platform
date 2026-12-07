---
"@shivaedev/server": minor
---

### Added

- A registration names the services the host's deferred `application` builds in `applicationServices`, with `applicationServices<Services>()` from `@shivaedev/server/applicationServices.ts`, such as `{ module: ConnectedApps, applicationServices: applicationServices<Grants>() } satisfies AppModule` for a service that needs the auth `betterAuthMount` returns, so `appModules` accepts a defined module whose operations yield them. The host's Layer still requires each listed service until the `services` Layer that `application` returns provides it.
