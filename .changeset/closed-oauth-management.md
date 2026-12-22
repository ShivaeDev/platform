---
"@shivaedev/identity": minor
---

### Breaking

- With the OAuth provider plugin, `betterAuthMount` serves only the addresses that an app which connects needs: `/oauth2/authorize`, `/oauth2/consent`, `/oauth2/continue`, `/oauth2/introspect`, `/oauth2/public-client`, `/oauth2/register`, `/oauth2/revoke` and `/oauth2/token`. The addresses that manage clients and consents, `/oauth2/userinfo` and `/oauth2/end-session` answer with HTTP 404, and of the JWT plugin only `/jwks` is served. Delete the `disabledPaths` that closed them by hand, and call `auth.api` on the server where you need one.
