# Other origins

A browser sends a person's login along with every request to your server, whichever website makes it. The server therefore accepts requests only from pages at `PUBLIC_URL`. This page is for an app whose pages come from somewhere else as well.

## A website on another address

List every address at which people open it, `PUBLIC_URL` included:

```ts
const mounted = yield* betterAuthMount(AppAuth, {
	origin: { allow: ["https://notes.example.com", "https://www.example.com"], missing: "allow" },
});
```

This one list counts for sign-in, for every operation and for the answers that let a browser read across addresses. A path, a pattern or `*` does not work in it.

In the browser, name the server and send the login along. Better Auth's client does so by itself; a `fetch` of your own needs `credentials: "include"`:

```ts
import { nameHost } from "@shivaedev/contract/namedHost.ts";

nameHost({ origin: "https://notes.example.com", bearerToken: null });
const client = createAuthClient({ baseURL: "https://notes.example.com" });
```

`www.example.com` and `notes.example.com` share a login. For an address with another ending, such as `example.org`, the browser holds the login back until you allow it. Both have to use HTTPS then, and some browsers refuse it even so:

```ts
export const AppAuth = defineAuth({
	options: {
		advanced: { defaultCookieAttributes: { sameSite: "none", secure: true } },
		emailAndPassword: { enabled: true },
	},
});
```

### Requests that name no website

Programs send no `Origin`. `missing: "allow"` lets them ask, and they still need a login. `missing: "reject"` keeps them out, your own scripts and servers included. A browser names no website either when somebody opens a link, so with `"reject"` a [route of your own](../../server/README.md#add-a-route-of-your-own) for people who are signed in cannot be a link.

## A phone shell that you built yourself

[`startNative`](https://github.com/ShivaeDev/platform/tree/main/packages/native#start-the-app-on-the-phone) does all of this. Without it, name the exact origins of the page inside your app:

```ts
export const AppAuth = defineAuth({
	nativeOrigins: ["capacitor://localhost", "https://localhost"],
	options: { emailAndPassword: { enabled: true } },
});
```

**Never list a website there.** A page from `nativeOrigins` receives the login as text and keeps it, and a cookie from it never counts.

The shell stores that login. Write a Layer for `SessionCredential` with `read`, `write` and `clear` over the phone's secure storage, never over `localStorage`, and with `openProvider` for [Google](https://github.com/ShivaeDev/platform/blob/main/packages/identity/docs/google.md). Then give it to both clients before the first page shows:

```ts
import { createAuthClient } from "better-auth/react";
import { Effect } from "effect";
import { nameHost } from "@shivaedev/contract/namedHost.ts";
import { sessionCredentialPlugin } from "@shivaedev/identity/client/adapters/sessionCredentialPlugin.ts";
import { storedCredential } from "@shivaedev/identity/client/SessionCredential.ts";
import { shellCredential } from "#client/adapters/shellCredential.ts";

const origin = "https://notes.example.com";

export const client = createAuthClient({ baseURL: origin, plugins: [sessionCredentialPlugin(shellCredential)] });
nameHost({ origin, bearerToken: Effect.provide(storedCredential, shellCredential) });
```

`openProvider` stores what it is given, and opens its `url` in the phone's browser, because Google refuses a page inside an app. A link with its `scheme` opens the app again. Hand that link to `finishSignIn` from `@shivaedev/identity/client/adapters/finishSignIn.ts`, which saves the login and answers with the page to load.

The plugin saves the login after a sign-in, sends it, and clears it after a sign-out or when the server says that it has ended.
