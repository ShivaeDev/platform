# GitHub Apps

For someone whose story is about an application that works as a GitHub App. `fakeGitHubApp` exchanges the app's signed JWT for installation tokens, as GitHub does. What the repositories hold is up to your routes:

```ts
import { fakeGitHubApp } from "@shivaedev/test-kits/github/fake.ts";

const github = yield* fakeGitHubApp({
	routes: ({ installationToken }) => ({
		repository: {
			guard: installationToken,
			path: "/repos/acme/widgets/issues/3",
			reply: () => ({ body: { title: "Ship widgets" } }),
		},
	}),
});
```

Give the real `@shivaedev/github` client `credentials.appId`, `Redacted.make(credentials.privateKey)`, an installation's ID, and `github.server.url` as its `apiUrl`.

Routes are those of [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service), for REST and for GraphQL's POST alike, and `github.server` has its controls for rate limits, delays and failures. The guard `installationToken` lets a living token in, and `appRequest` the app's own JWT. Inside a reply, `installationOf(request)` and `scopeOf(request)` say whose token it is and what it may do.

## Installations and tokens

- Every installation exists, until `installations` names the only ones that do. Another one's exchange answers 404.
- `suspend(installationId)` refuses its exchanges with 403 until `unsuspend(installationId)`. `suspended` names those that start that way.
- A token lives an hour of the story's clock, or as long as `tokenLifetime` says, and `setTokenLifetime(duration)` changes that for later ones. The client renews it five minutes before the end.
- `revoke(installationId)` ends the tokens that the installation has. The next request gets 401, and the client exchanges a new one.

`state.tokenRequests` lists every exchange with its outcome and with the permissions and repositories that the application asked for. `server.requests` lists all requests.

When several fixtures share one App key, make it once with `githubAppCredentials()` from `@shivaedev/test-kits/github/adapters/credentials.ts` and pass it as `credentials`.

## GitHub sends a webhook

Send it with [`deliverWebhook`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#send-deliveries-in-stories). Pass `github.webhookSource` as its `source` and the headers `x-github-delivery` and `x-github-event`, and give the application's receiver `credentials.webhookSecret`.
