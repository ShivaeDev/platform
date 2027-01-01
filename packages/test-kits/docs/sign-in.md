# Sign-in

For someone whose story starts with a person who is already signed in, or is about signing in through another provider. Minting a session skips the application's own sign-in, so a story about that flow drives the real one.

## Start signed in

A story that starts the whole app writes [`host.signedIn("alice")`](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/README.md#the-running-app), with the same options as here. In a kit that does not start the whole app, `mintUser` takes the application's own auth declaration and returns `alice@app.test`, signed in with the declaration's default role:

```ts
import { AUTH_TEST_SECRET, mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";

const alice = yield* mintUser(AppAuth, { origin: host.baseUrl }, "alice", {
	providerAccounts: [{ accessToken: "alice-token", accountId: "1001", providerId: "github", scopes: ["repo"] }],
	role: "owner",
});
```

- **The host** runs with `BETTER_AUTH_SECRET` set to `AUTH_TEST_SECRET`; otherwise it refuses the session.
- **`origin`** is the address that the person sees, because the cookie belongs to that host.
- **`providerAccounts`** links accounts as if the person had signed in there.
- **`password`** is for a story that asks for it. Without one, she can only use the session she has.

The answer has the user, the session, and its `headers` and `cookies` for a client, such as `visitor.seedCookies(cookies)`.

A user with fields of your own comes from `signedInUser(auth, fields)`, and the same user again after a session ran out from `signInAgain(auth, userId)`. Both take a Better Auth instance: the application's own, or `storyAuth(declaration, host)`. All three are in the same module.

## Sign in through another provider

`fakeOauthProvider` is a whole OAuth 2.0 and OpenID Connect provider on this machine. The application's real Better Auth handles the redirects, the exchange and the session:

```ts
import { fakeOauthProvider } from "@shivaedev/test-kits/identity/oauth.ts";

const provider = yield* fakeOauthProvider({
	profile: { email: "alice@example.test", name: "Alice", sub: "123" },
});
```

Give Better Auth `provider.credentials`. For GitHub and Google, keep the real client and [route](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#send-outside-requests-to-the-fake) the provider's hosts to `provider.server.url`: `github.com` and `api.github.com`, or `accounts.google.com` and `oauth2.googleapis.com`. For another OIDC provider, use the `genericOAuth` plugin with `discoveryUrl: provider.discoveryUrl`, the scopes `openid`, `profile` and `email`, and `requireIdTokenVerification: true`.

The person agrees, unless you yield `provider.refuseConsent()` before the visit. A code works for a minute of the story's clock, so move the clock between the redirect and the callback to let it expire. `profile` may be a function, for a story with several people, and `routes` adds endpoints of the provider, such as its organizations.
