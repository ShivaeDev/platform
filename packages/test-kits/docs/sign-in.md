# Sign-in

For someone whose story starts with a person who is already signed in, or is about signing in through another provider. Minting a session skips the application's own sign-in, so a story about that flow drives the real one.

## Start signed in

`mintUser` takes the application's own auth declaration and returns `alice@app.test`, signed in with the declaration's default role:

```ts
import { AUTH_TEST_SECRET, mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";

const alice = yield* mintUser(AppAuth, { origin: host.baseUrl }, "alice", {
	providerAccounts: [{ providerId: "github", accountId: "1001", accessToken: "alice-token", scopes: ["repo"] }],
	role: "owner",
});
```

- **The host** runs with `BETTER_AUTH_SECRET` set to `AUTH_TEST_SECRET`; otherwise it refuses the session.
- **`providerAccounts`** links accounts as if the person had signed in there. The tokens are stored as Better Auth stores them, encrypted when the declaration says so.
- **What you get** is the user, the session, its token, and `headers` and `cookies` for a client.

For an HTTP visitor, put the cookies into its jar. Mint with the visitor's public URL, because the cookie belongs to that host:

```ts
const ada = yield* httpVisitor(upstream, { baseUrl: publicUrl });
const { cookies } = yield* mintUser(AppAuth, { origin: publicUrl }, "ada");
yield* ada.seedCookies(cookies);
```

`sessionCookie(cookies)` from `@shivaedev/test-kits/identity/sessionCookie.ts` finds the session cookie in any list of cookies, whether or not the host sets secure ones, so that no kit spells its name.

## Other people and sessions

These take a Better Auth instance: the application's own, or `storyAuth(declaration, host)`.

| You want                                     | Use                                                                                                                                                               |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A user with fields of your own               | `signedInUser(auth, fields)`                                                                                                                                      |
| The same user again, after a session ran out | `signInAgain(auth, userId)`, on the story's clock                                                                                                                 |
| A user with a password                       | `passwordUser`. Give it a `passwordHash` when hashing is not what the story is about                                                                              |
| Which provider credentials are stored        | `storedProviderAccounts(auth, userId)` from `@shivaedev/test-kits/identity/adapters/providerAccounts.ts`. It says which are stored and never returns their values |

## Sign in through another provider

`fakeOauthProvider` is a whole OAuth 2.0 and OpenID Connect provider on this machine. The application's real Better Auth handles the redirects, the exchange and the session:

```ts
import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";

const provider = yield* fakeOauthProvider({
	profile: { sub: "123", email: "alice@example.test", name: "Alice" },
});
```

Give Better Auth `provider.credentials`. With OIDC, use its `genericOAuth` plugin with `discoveryUrl: provider.discoveryUrl`, the scopes `openid`, `profile` and `email`, and `requireIdTokenVerification: true`. For GitHub, keep the real client and [route](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#send-outside-requests-to-the-fake) `github.com` and `api.github.com` to `provider.server.url`.

- The person agrees, unless you yield `provider.refuseConsent()` before the visit.
- A code works once, for a minute of the story's clock. Move the clock between the redirect and the callback to let it expire.
- `profile` may be a function of the authorization request, for a story with several people.
- `routes` adds endpoints of the provider, such as its organizations, and `provider.server` has the controls of [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service).
- Refreshed tokens and signing out at the provider are not part of it.

## A token for the app's MCP server

`mcpBearerToken` grants an OAuth client access for a signed-in user, signed with the app's own key. It needs Better Auth's JWT and MCP provider plugins:

```ts
import { mcpBearerToken } from "@shivaedev/test-kits/mcp/adapters/bearerToken.ts";

const access = yield* mcpBearerToken(auth, {
	userId: alice.user.id,
	clientId: client.clientId,
	resource: `${publicUrl}/mcp`,
});
```

Send `access.headers`. The token lasts an hour of the story's clock, and the app refuses it once the grant `access.grantId` is revoked. The consent page and the code exchange are skipped.
