# @shivaedev/http

Calls to outside HTTP APIs that end in a value or a typed failure, and routes that read a request body only up to a limit. Everything wraps Effect's own `effect/http`.

## Call an outside API

`makeApiClient` makes one client per API, and each call names the Schema of its answer:

```ts
import { Effect, Schema } from "effect";
import { HttpClientRequest } from "effect/http";
import { makeApiClient } from "@shivaedev/http/apiClient.ts";

const Food = Schema.Struct({ name: Schema.String });

const example = Effect.gen(function* () {
	const foods = yield* makeApiClient({ source: "foods", bodyLimit: 256 * 1024, timeout: "6 seconds" });

	const oats = yield* foods.read("https://api.example/foods/oats", Food);
	const renamed = yield* foods.write(
		HttpClientRequest.patch("https://api.example/foods/oats").pipe(HttpClientRequest.bodyJsonUnsafe({ name: "Oats" })),
		Food,
	);
	yield* foods.send(HttpClientRequest.post("https://api.example/foods/oats/publish"));
	return { oats, renamed };
});
```

- **`read`** asks for something and gives an `Option`. A 404 is `Option.none()`. A search that posts its criteria is a read too. `readBytes` does the same for an answer that is not JSON.
- **`write`** changes something and gives the decoded answer. A 404 fails.
- **`send`** changes something when only the status matters, and does not read the answer.

The client takes `HttpClient` from the environment, so provide `FetchHttpClient.layer` from `effect/http`. Without a `timeout` a call may take 30 seconds; choose less where a person waits.

**A `write` or `send` that timed out may still have reached the API,** so repeat it only when the API allows that.

**An address that somebody typed also reaches what only your server can see,** such as another service beside it. Before you open one, for a link preview or an import, compare its host with the ones you mean.

When an API often gets one field wrong, wrap its Schema in `optionalField` from `@shivaedev/http/optionalField.ts`. A broken value then reads as missing instead of failing the whole answer.

### Keep answers for a while

`cacheFor` keeps each answer of `read`, a 404 included. The answers live in the client, and the Schema is part of what makes two reads the same. So build the client once, in the Layer of the service that owns the API, and keep the Schema in a constant:

```ts
import { Context, Effect, Layer, type Option } from "effect";
import { type ApiClientError, makeApiClient } from "@shivaedev/http/apiClient.ts";

export class FoodSource extends Context.Service<
	FoodSource,
	{ readonly food: (name: string) => Effect.Effect<Option.Option<typeof Food.Type>, ApiClientError> }
>()("app/FoodSource") {}

export const foodSource = Layer.effect(
	FoodSource,
	Effect.gen(function* () {
		const foods = yield* makeApiClient({ source: "foods", bodyLimit: 256 * 1024, cacheFor: "5 minutes" });
		return { food: (name: string) => foods.read(`https://api.example/foods/${encodeURIComponent(name)}`, Food) };
	}),
);
```

### Failures

Every failure is an `ApiClientError`, and its `reason` says what happened. Let an operation of `@shivaedev/contract` fail with it. For an outage, such as a timeout, a lost connection or the statuses 429 and 5xx, the person reads your app's text for an outage, and a query asks again by itself. Any other failure is on your [Errors page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#hear-of-an-error). Nothing that the API answered reaches the browser. Catch `ApiClientError` only in two cases:

- Your app does something else then, such as showing an older value.
- The person can do something else meanwhile. Fail with a [`ServiceUnavailable`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#choose-a-failure) in your words, such as "The forecast is away. Plan your trip without it and add it later."

To act on the API's own explanation, such as a revoked grant, give the client an `errorSchema`. `errorBody` then has the decoded explanation, or is missing when it does not fit:

```ts
const OauthError = Schema.Struct({ error: Schema.String });

const tokens = yield* makeApiClient({ source: "whoop", errorSchema: OauthError, bodyLimit: 64 * 1024 });
const refreshed = yield* tokens
	.write(
		HttpClientRequest.post("https://api.example/oauth2/token").pipe(HttpClientRequest.bodyUrlParams({ grant_type: "refresh_token", refresh_token })),
		Token,
	)
	.pipe(
		Effect.catchTag("ApiClientError", (failure) =>
			Effect.fail(failure.errorBody?.error === "invalid_grant" ? new GrantRevoked() : new ProviderUnavailable()),
		),
	);
```

### When the API refuses your key

A key that ran out or was not paid for fails every call until somebody renews it. `reportRefusedKey` puts one error on the Errors page that names the service and the setting, whenever the API answers 401, 402 or 403:

```ts
import { HttpClient } from "effect/http";
import { reportRefusedKey } from "@shivaedev/http/reportRefusedKey.ts";

const http = reportRefusedKey(yield* HttpClient.HttpClient, { service: "USDA", setting: "USDA_API_KEY" });
const foods = yield* makeApiClient({ source: "usda", bodyLimit: 256 * 1024 }).pipe(Effect.provideService(HttpClient.HttpClient, http));
```

**Use it only for a key of your app.** When a person connects an account of their own, such as a watch, a refusal ends that one connection, and there is nothing for you to renew.

### An API that is down

You need no alert of your own: when an API has failed for more than 15 minutes, the client logs one error, which is on the Errors page and in its mail.

While an API is down, everybody waits for the timeout. To fail at once instead, provide Effect's `CircuitBreaker` where the client is built. After the open time one call tries again:

```ts
import { CircuitBreaker } from "effect/persistence";

const breaker = CircuitBreaker.layer({ tripPolicy: CircuitBreaker.consecutive(5), openDuration: "30 seconds" }).pipe(
	Layer.provide(CircuitBreaker.layerStoreMemory()),
);

export const guardedFoodSource = foodSource.pipe(Layer.provide(breaker));
```

Clients with the same `source` share a circuit, so give two APIs two names.

## Build your own integration

When an API needs a request stack of its own, as GitHub's and Discord's do, start from `filterStatus(client)` in `@shivaedev/http/filterStatus.ts`. It turns every status outside 2xx into a typed error of `@shivaedev/http/errors.ts`, which an operation can fail with [like an `ApiClientError`](#failures). `readBoundedJson` in `@shivaedev/http/body.ts` reads an answer up to a limit.

**The error names the address of the call.** When the address itself holds a token, as a Discord webhook's does, pass a label without it as `url`.

## Read a request body

`readBoundedBody()` gives a route the exact bytes of its request, and answers 413 to a larger one. `webHost` allows 1 MiB. Another limit goes on the route:

```ts
import { ByteSize, Effect } from "effect";
import { HttpIncomingMessage, HttpServerResponse } from "effect/http";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
import { httpRoute } from "@shivaedev/identity/server/httpRoute.ts";

const routes = httpRoute("POST", "/api/echo", "signedIn", () =>
	readBoundedBody().pipe(
		Effect.map((body) => HttpServerResponse.uint8Array(new Uint8Array(body))),
		Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(64 * 1024)),
	),
);
```

## Serve a library's Fetch handler

A library that answers a Fetch `Request` with a `Response`, such as an auth provider or the MCP SDK, becomes a route through `fetchRoute`:

```ts
import { Effect } from "effect";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";
import { httpRoute } from "@shivaedev/identity/server/httpRoute.ts";

const libraryRoute = httpRoute(
	"POST",
	"/api/library",
	"signedIn",
	fetchRoute((request, client) => Effect.promise(() => library.handle(request))),
);
```

The body has the same limit as above. `client` is the caller's address. Take it from there and not from a header such as `X-Forwarded-For`, which anybody can send: `fetchRoute` believes those only from your proxy. Another route gets the same address from `clientAddress` in `@shivaedev/http/server/clientAddress.ts`, given the settings in `HostClientAddress` beside it.

An operation has no `client`. It asks `visitorAddress` from `server/visitorAddress.ts`, which is the address as text, such as for [the key of a rate limit](https://github.com/ShivaeDev/platform/tree/main/packages/rate-limit#limit-people-without-an-account).

## Answer with an agent

`agentRoute` makes a handler of an agent of `effect/ai`. The agent speaks AG-UI, and its answer streams:

```ts
import { AgUiServer } from "effect/ai";
import { agentRoute } from "@shivaedev/http/server/agentRoute.ts";
import { httpRoute } from "@shivaedev/identity/server/httpRoute.ts";

const agent = AgUiServer.agent({ maxSteps: 8, system: "You help people with their trips.", toolkit: HelpTools });

export const help = httpRoute("POST", "/api/help", "signedIn", agentRoute(agent));
```

A tool that names `SessionUser` in its `dependencies` finds who asks. [`@shivaedev/chat`](https://github.com/ShivaeDev/platform/tree/main/packages/chat#readme) is the conversation on the page.

## Install

```sh
pnpm add @shivaedev/http effect
```
