---
"@shivaedev/server": minor
---

### Added

- `appHost({ aliasHosts: ["example.com"] })` permanently redirects requests for those hosts to the same path and query on `PUBLIC_URL` and never serves the app there. Paths under `/.well-known/`, such as the phone-app association files, are still answered on the alias, and a missing one is not found instead of the SPA's page. The alias is read from `X-Forwarded-Host` only from a trusted proxy.
