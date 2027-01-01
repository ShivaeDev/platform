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

Give the real `@shivaedev/github` client `credentials.appId`, `Redacted.make(credentials.privateKey)`, an installation's ID, and `github.server.url` as its `apiUrl`. Every installation exists.

Routes are those of [`fakeHttpService`](https://github.com/ShivaeDev/platform/blob/main/packages/test-story/docs/http.md#play-an-outside-service), for REST and for GraphQL's POST alike, and `github.server` has its controls for rate limits, delays and failures. **A route without a `guard` answers anybody,** so its story does not show that the app sent its token. The guard `installationToken` lets a living token in, and `appRequest` the app's own JWT. Inside a reply, `installationOf(request)` and `scopeOf(request)` say whose token it is and what it may do.

A token lives an hour of the story's clock. `revoke(installationId)` ends the tokens that the installation has, and `suspend(installationId)` refuses it new ones. `state.tokenRequests` lists every exchange with the permissions and repositories that the application asked for.

## GitHub sends a webhook

Send it with [`deliverWebhook`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#test-it). Pass `github.webhookSource` as its `source` and the headers `x-github-delivery` and `x-github-event`, and give the application's receiver `credentials.webhookSecret`.
