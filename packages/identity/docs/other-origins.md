# Other origins

A browser sends a person's login along with every request to your server, whichever website makes it. The server therefore accepts requests only from pages at `PUBLIC_URL`. This page is for an app that also has a website on another address. An installed app needs nothing from here: [`native`](https://github.com/ShivaeDev/platform/tree/main/packages/native#connect-the-host) does it.

List every address at which people open the app, `PUBLIC_URL` included:

```ts
const mounted = yield* betterAuthMount(AppAuth, {
	origin: { allow: ["https://notes.example.com", "https://www.example.com"], missing: "allow" },
});
```

This one list counts for sign-in and for every operation. A path, a pattern or `*` does not work in it.

`missing` is about requests that name no website, such as those of a program. With `"allow"` they still need a login. `"reject"` keeps your own scripts out too, and a [route of your own](https://github.com/ShivaeDev/platform/tree/main/packages/server#add-a-route-of-your-own) for signed-in people can then no longer be a link, because a browser names no website when somebody opens one.

In the browser, name the server before the app starts. A `fetch` of your own needs `credentials: "include"`:

```ts
import { nameHost } from "@shivaedev/contract/namedHost.ts";

nameHost({ bearerToken: null, origin: "https://notes.example.com" });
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

**Never list a website in `nativeOrigins`.** A page from there receives the login as text and keeps it.
