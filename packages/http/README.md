# @shivaedev/http

Calls to outside HTTP APIs that end in a value or a typed failure, and native routes that read a request body only up to a limit. Everything wraps Effect's own `effect/http`; nothing replaces it.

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

| Call                     | Use it to                                                                                  | It gives                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `read(request, schema)`  | ask for something. A URL is sent as a GET; a search that posts its criteria is a read too. | An `Option`. A 404 is `Option.none()`: the API says that there is no such thing.                                  |
| `readBytes(request)`     | ask for something that is not JSON, such as a file                                         | An `Option` of the bytes. A 404 is `Option.none()` here too.                                                      |
| `write(request, schema)` | change something and use the answer                                                        | The decoded value. A 404 fails.                                                                                   |
| `send(request)`          | change something when only the status matters                                              | Nothing. The body is not read. A redirect fails, because the login page behind it says nothing about the command. |

Wrap a field that the API often gets wrong in `optionalField` from `optionalField.ts`: a broken value then reads as missing.

A timed-out `write` or `send` may still have reached the API, so repeat it only when the API allows that.

**An address that somebody typed also reaches what only your server can see,** such as another service beside it. Before you open one, for a link preview or an import, compare its host with the ones you mean.

The client takes the native `HttpClient` from the Effect environment; provide `FetchHttpClient.layer` or another one. You can build it for each call. Only a client that keeps answers has to be built once.

### Options

| Option        | What it does                                                                                                   |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `source`      | Names the API in failures and logs, and is its circuit breaker's key.                                          |
| `bodyLimit`   | The most bytes of an answer that are read, counted after unpacking.                                            |
| `timeout`     | How long one call may take, its body included. 30 seconds unless you set it; choose less where a person waits. |
| `cacheFor`    | Keeps each answer of `read` this long, a 404 included and a failure never.                                     |
| `errorSchema` | Decodes the explanation in a refusal, see below.                                                               |

`cacheFor` holds up to 256 answers. Two reads share one only when their schema, method, URL, query, headers and body are the same, so keep the schema in a constant; a body that is a stream or form data is not kept. Build such a client once, in the Layer of the service that owns the API, or the answers are lost with it:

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

Use a `Context.Service` as above, not the `initialize` of `defineService`, which Quality keeps free of dependencies. Other services name `FoodSource` in `requires`.

### Failures

Every failure is an `ApiClientError` with the `source` and a `reason`:

| `reason`         | What happened                                                                                                                                                                |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`         | The API refused. `status` has the number and `bodyExcerpt` the start of its explanation, if there is one. When the API says when to come back, `retryAfter` is that instant. |
| `timeout`        | The call took too long.                                                                                                                                                      |
| `transport`      | No connection, or it was lost.                                                                                                                                               |
| `body-too-large` | The answer is over `bodyLimit`.                                                                                                                                              |
| `decode`         | The answer does not fit the call's `schema`.                                                                                                                                 |
| `circuit-open`   | The circuit breaker let nothing through.                                                                                                                                     |

An operation of `@shivaedev/contract` lets it fail. For `timeout`, `transport`, `circuit-open` and the statuses 429 and 5xx the person reads your app's text for an outage, and a query asks again by itself. Any other failure is an unexpected error, which your [Errors page](https://github.com/ShivaeDev/platform/tree/main/packages/admin#hear-of-an-error) lists. Nothing that the API answered reaches the browser. Catch `ApiClientError` only in two cases:

- Your app does something else then, such as showing an older value.
- The person can do something else meanwhile. Fail with a [`ServiceUnavailable`](https://github.com/ShivaeDev/platform/tree/main/packages/errors#choose-a-failure) in your words, such as "The forecast is away. Plan your trip without it and add it later."

To act on the explanation, such as a revoked grant, give the client an `errorSchema`. `errorBody` then has the decoded explanation, or is missing when it does not fit:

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

**What stays private.** An excerpt has at most 2048 bytes, and secrets in it, such as the value of `refresh_token`, read `<redacted>`; `errorBody` is decoded from that excerpt. Each call writes one debug log line with the source, the method and the address without its query, where a path segment that looks like an id reads `:id`. Spans hide the values of a query. An id that the API repeats in its explanation stays in the excerpt.

### When the API refuses your key

A key that ran out or was not paid for fails every call until somebody renews it. `reportRefusedKey` logs an error when the API answers 401, 402 or 403, so it stands on the Errors page and in its mail:

```ts
import { HttpClient } from "effect/http";
import { reportRefusedKey } from "@shivaedev/http/reportRefusedKey.ts";

const http = reportRefusedKey(yield* HttpClient.HttpClient, { service: "USDA", setting: "USDA_API_KEY" });
const foods = yield* makeApiClient({ source: "usda", bodyLimit: 256 * 1024 }).pipe(Effect.provideService(HttpClient.HttpClient, http));
```

The error reads "USDA refuses our key. Renew it or pay for it at USDA, then set USDA_API_KEY." The call itself fails as before. With `filterStatus`, wrap the client before you pass it on.

**Use it only for a key of your app.** When a person connects an account of their own, such as a watch, a refusal ends that one connection, and there is nothing for you to renew.

### An API that is down

A short outage only fails the calls that hit it. Once three calls in a row have failed over more than 15 minutes, the client logs one error, such as "usda has been down for more than 15 minutes", which stands on the Errors page and in its mail. The next one comes only after the API has answered again.

Without a circuit breaker, everybody waits for the timeout while an API is down. With Effect's `CircuitBreaker` in the environment in which the client is built, calls fail at once after a run of failures, and after the open time one call tries again:

```ts
import { CircuitBreaker } from "effect/persistence";

const breaker = CircuitBreaker.layer({ tripPolicy: CircuitBreaker.consecutive(5), openDuration: "30 seconds" }).pipe(
	Layer.provide(CircuitBreaker.layerStoreMemory()),
);

export const guardedFoodSource = foodSource.pipe(Layer.provide(breaker));
```

A timeout, a lost connection and the statuses 408, 500, 502, 503 and 504 count as failures. Other refusals do not, because the API answered. Clients with the same `source` share a circuit, so give them the same policy. `layerStoreRedis` shares it between processes.

## Build your own integration

When an API needs its own request stack, such as GitHub's or Discord's, use the parts on native responses:

- **`filterStatus(client, options?)`** from `filterStatus.ts` lets 2xx through and turns every other status into an error of `errors.ts`: `RemoteUnauthorized` (401), `RemoteForbidden` (403), `RemoteNotFound` (404), `RemoteGone` (410), `RemoteRateLimited` (429, or 503 with `Retry-After`) or `RemoteHttpError`. The message reads `HTTP 400: POST api.example/token: {"error":"invalid_grant"}`. `checkStatus(response, options?)` does the same for one response, and `isRemoteStatusError(error)` recognizes them all. An operation lets them fail [as an `ApiClientError`](#failures).
- **Their options** are `errorSchema`, `excerptBytes` for an API that explains itself at length, and `url`, a label for the failure when the address itself holds a token.
- **`readBoundedJson(response, limit, schema)`**, `readBoundedText` and `readBoundedBody` from `body.ts` read an answer up to a limit and fail with `ResponseBodyTooLarge` beyond it. An answer without a body reads as empty.
- **`parseRetryAfter(header, now)`** gives the instant that a `Retry-After` header names, or `undefined`.
- **`DEFAULT_EXCHANGE_BUDGET`** from `defaults.ts` is the 30 seconds, for `Effect.timeoutOrElse` around a whole call.

## Read a request body

`readBoundedBody()` from `server/boundedBody.ts` gives a native route the exact bytes of its request, up to Effect's `MaxBodySize`:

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

A larger body fails with `RequestBodyTooLarge`, which answers 413 by itself. `webHost` sets 1 MiB for every route. On a host without a `MaxBodySize`, every body is refused.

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

Except for GET and HEAD, the body needs a `MaxBodySize`, as above. `request.signal` aborts when the caller disconnects before your handler has answered.

`client` is the caller's address, with `source` `"peer"` or `"forwarded"`. Forwarding headers count only from a trusted proxy; from anyone else they are removed. `webHost` sets the proxy from `TRUSTED_PROXY` and the header from `AUTH_CLIENT_IP_HEADER`; elsewhere, provide `HostClientAddress` from `server/HostClientAddress.ts`. `clientAddress(options)` from `server/clientAddress.ts` gives any other route the same address, `clientIpHeaderConfig` beside it reads the header's setting, and `TrustedProxy` from `server/adapters/trustedProxy.ts` is the Schema for a list of addresses and ranges.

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

`pnpm add @shivaedev/http effect`. There is no root entry; import the module that defines the name.
