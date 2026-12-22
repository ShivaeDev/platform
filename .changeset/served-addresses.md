---
"@shivaedev/identity": minor
---

### Breaking

- `betterAuthMount` serves only the Better Auth addresses that the declaration needs and answers every other one with HTTP 404. Without `emailAndPassword` the password, email-change and reset addresses are closed, and without a provider the social sign-in addresses are. Every other plugin that you declare keeps its own addresses. Delete the `disabledPaths` that closed password, account-linking or admin addresses by hand.
- `preset: "provider-only"` is gone. Delete it: an application that declares only `socialProviders` gets the same closed addresses. The preset also removed provider tokens from new accounts and turned the account cookie off. An application that wants no stored tokens removes them in `databaseHooks.account`.
- No application serves the Better Auth admin plugin's addresses, `/link-social`, `/unlink-account`, `/list-accounts`, `/account-info`, `/get-access-token`, `/refresh-token`, `/verify-password` or `/ok` any more. Call `auth.api` on the server instead.
