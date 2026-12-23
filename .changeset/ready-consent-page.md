---
"@shivaedev/mcp": minor
"@shivaedev/identity": minor
---

### Added

- `@shivaedev/mcp`: `consentPage({ app: "Notes" })` from `@shivaedev/mcp/client/consentPage.ts` is the page at `/consent` that asks a person whether a program may use the app as them. It shows no Allow for a request that has expired or that somebody changed.
- `@shivaedev/identity`: `continuedSignIn` from `@shivaedev/identity/client/adapters/continuedSignIn.ts` lets a sign-in of your own, such as one with a username, lead on to the question of a waiting program.

### Fixed

- `@shivaedev/identity`: Somebody who connects a program and stays longer than ten minutes on the sign-in page is signed in. Before, the right password was refused. Take `oauthProviderClient()` out of your auth client for this, because it still sends the expired request.

### Breaking

- `@shivaedev/mcp`: `mcpProvider` takes only `resource` and `schema`. Delete `loginPage`, `consentPage`, `scopes`, `allowDynamicClientRegistration` and `allowUnauthenticatedClientRegistration`; they are fixed now, with the sign-in page at `/sign-in` and the question at `/consent`. Delete your own consent page with `answerConsent.ts`, and `oauthProviderClient()` in your auth client, and add `consentPage({ app: "Notes" })` to your client modules.
- `@shivaedev/mcp`: Import `mcpProvider` and `betterAuthMcp` from `@shivaedev/mcp/server/adapters/betterAuth.ts` instead of `@shivaedev/mcp/adapters/betterAuth.ts`, and `mcpRoutes` and the type `Audience` from `@shivaedev/mcp/server/routes.ts` instead of `@shivaedev/mcp/routes.ts`. `audienceTools.ts` moved to `@shivaedev/mcp/server/audienceTools.ts` too.
- `@shivaedev/identity`: `/api/auth/oauth2/public-client` answers 404. Delete a call of `client.oauth2.publicClient` and use `consentPage` of `@shivaedev/mcp`, which shows the program's name.
