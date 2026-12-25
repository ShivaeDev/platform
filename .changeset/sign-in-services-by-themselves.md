---
"@shivaedev/server": minor
---

### Breaking

- A module's operations use Identity's `OauthGrants` and `UserDirectory` without a line in the registration, so `applicationServices` and `@shivaedev/server/applicationServices.ts` are gone. Delete the field: `{ module: ConnectedClients } satisfies AppModule` is the whole registration of the connected clients. The host still does not compile when the app's sign-in leaves such a service out. A service of your own goes into the registration's `services` or `ports`.
