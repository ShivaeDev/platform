# @shivaedev/http

Bounded bodies, typed status failures, paginated requests and Fetch API handlers for Effect's HTTP client and server. Calls to outside APIs and native routes stay on `effect/http`, without unbounded reads, untyped status checks or client addresses an untrusted peer forged.

## Why you want this

A remote API that answers with a 2 GB body, a 429 or a `Link` header to page 2 is ordinary, and every integration ends up writing the same size checks, status mapping and pagination loop. This package writes them once: responses become typed failures you can match on, and no body is read past the limit you set.

```ts
import { Effect, Schema, Stream } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import { readBoundedJson } from "@shivaedev/http/body.ts";
import { filterStatus } from "@shivaedev/http/filterStatus.ts";
import { paginate } from "@shivaedev/http/paginate.ts";

const items = Effect.gen(function* () {
	const client = filterStatus(yield* HttpClient.HttpClient);
	return yield* paginate(client, HttpClientRequest.get("https://api.example/items")).pipe(
		Stream.mapEffect((response) => readBoundedJson(response, 64 * 1024, Schema.Array(Schema.String))),
		Stream.runCollect,
		Effect.map((pages) => pages.flat()),
	);
});
```

`items` collects every page, fails with `RemoteRateLimited` when the API throttles, and never reads more than 64 KiB per page.

## Using it

### How to think about it

Everything here wraps a native `HttpClient`, `HttpClientResponse` or `HttpServerRequest`; nothing replaces them. Provide a native client Layer such as `FetchHttpClient.layer` from `effect/http`, compose the helpers onto it, and handle the typed failures they add to the error channel.

### Calling outside APIs

Every call to an outside JSON API goes through one `makeApiClient` from `apiClient.ts`, built once per source and payload schema. It reads the native `HttpClient`, and the `CircuitBreaker` below when there is one, from the Effect environment when it is built, and keeps them for its lifetime. Build it once in the source's own `Context.Service` Layer, as below, so its cache survives between calls, and let other services list that source in `requires`. Do not build it in a `defineService` `initialize`: it holds those dependencies, and the [service model](https://github.com/shivaedev/platform/blob/main/packages/service/AGENTS.md) keeps initializer state to owned caches, refs and locks, which Quality's `effect/service-model` enforces.

```ts
import { Context, Effect, Layer, type Option, Schema } from "effect";
import { type ApiClientError, makeApiClient } from "@shivaedev/http/apiClient.ts";
import { optionalField } from "@shivaedev/http/optionalField.ts";

const Food = Schema.Struct({ name: Schema.String, energy: optionalField(Schema.Number) });

export class FoodSource extends Context.Service<
	FoodSource,
	{ readonly product: (barcode: string) => Effect.Effect<Option.Option<typeof Food.Type>, ApiClientError> }
>()("app/FoodSource") {}

export const foodSource = Layer.effect(
	FoodSource,
	Effect.gen(function* () {
		const client = yield* makeApiClient({ source: "foods", schema: Food, bodyLimit: 256 * 1024, cacheFor: "5 minutes", timeout: "6 seconds" });
		return { product: (barcode: string) => client.read(`https://api.example/products/${encodeURIComponent(barcode)}`) };
	}),
);
```

A service that reads foods lists the source in `requires`, and its operation yields it:

```ts
import { Effect } from "effect";
import { defineService } from "@shivaedev/service/defineService.ts";
import { FoodSource } from "#FoodSource.ts";

export const lookUp = Effect.fn("Meals.lookUp")(function* (barcode: string) {
	return yield* (yield* FoodSource).product(barcode);
});

export const Meals = defineService({
	id: "app/Meals",
	requires: [FoodSource],
	initialize: Effect.void,
	methods: () => ({ lookUp }),
});
```

The client has three calls. Each checks the status with `filterStatus`; `read` and `write` then decode the body through `readBoundedJson`.

- `read(request)` asks the API for something. It takes a URL, which it sends as a GET, or any native `HttpClientRequest`, such as a search that takes its criteria as a POST body. It always answers with an `Option`: an HTTP 404 is the API answering that the thing does not exist, so it succeeds as `Option.none()`, and every other answer is `Option.some(value)`. Other statuses fail.
- `write(request)` changes something at the API, such as a token refresh or a mutation. It answers with the decoded value, is never cached, and an HTTP 404 fails with reason `status` like any other status. A timed-out write may still have reached the API, so retry it only when the API makes it idempotent.
- `send(request)` is a `write` whose answer says nothing beyond its status, such as promoting a deployment. It succeeds with no value on any successful status, whatever the body holds, and lets go of the connection without reading it. A redirect fails with reason `status` instead of being followed, because the page it leads to says nothing about the command.

Each exchange, from sending the request to decoding or dropping the body, has a time budget: `timeout` when the client sets one, and 30 seconds otherwise. Set a shorter `timeout` where a caller waits, such as an interactive search, so a dead source answers quickly.

Set `cacheFor` to reuse `read` answers. The cache keeps each successful answer, `Option.none()` from a 404 included, for that long, holds at most 256 answers and evicts the least recently read one; a failed read is fetched again on the next call. The cache key is everything the outside API sees: the method, URL, query parameters, headers and body, so `read(url)` and `read(HttpClientRequest.get(url))` share one entry. A request whose body is a stream, raw value or form data cannot be compared and is sent uncached. Leave out `cacheFor` for an API whose answers must not be reused, such as a provider's measurements or account state; every `read` then reaches the outside API.

```ts
const search = (criteria: { readonly query: string; readonly pageSize: number }) =>
	HttpClientRequest.post("https://api.example/foods/search").pipe(HttpClientRequest.bodyJson(criteria), Effect.orDie, Effect.flatMap(client.read));
```

Set `errorSchema` when the API explains a failure in a JSON body the caller must act on, such as an OAuth token endpoint answering HTTP 400 with `{"error":"invalid_grant"}`. A status failure then carries `errorBody`, typed by the schema, when the failure's `bodyExcerpt` decodes through it. Decoding reads only that excerpt, so `errorBody` holds no more than the bounded, redacted excerpt does: a body cut at its limit does not decode, and secrets such as a `refresh_token` value read `<redacted>`. Decode only the fields you need.

```ts
const OauthError = Schema.Struct({ error: Schema.String });

const tokens = yield* makeApiClient({ source: "whoop", schema: Token, errorSchema: OauthError, bodyLimit: 64 * 1024, timeout: "20 seconds" });
const refreshed = yield* tokens
	.write(HttpClientRequest.post("https://api.example/oauth2/token").pipe(HttpClientRequest.bodyUrlParams({ grant_type: "refresh_token", refresh_token })))
	.pipe(
		Effect.catchTag("ApiClientError", (failure) =>
			Effect.fail(failure.errorBody?.error === "invalid_grant" ? new GrantRevoked() : new ProviderUnavailable()),
		),
	);
```

All three calls share the status check, the time budget, the `ApiClientError` failures, the request log and the circuit breaker below, keyed by `source`, so clients of one source with different schemas share one circuit. A cached read's request log and spans use the context the client was built in; an uncached call's use its caller's.

Failures are `ApiClientError` from `apiClient.ts`, with the configured `source` and a `reason`: `timeout`, `body-too-large`, `status`, `decode`, `transport`, `invalid-limit`, or `circuit-open` and `circuit-store` from a circuit breaker. A status failure also carries `status`, `bodyExcerpt` when the status failure has one, `errorBody` from `errorSchema` above, and `retryAfter`, the UTC instant from a `RemoteRateLimited` answer's `Retry-After` header, when there is one. They retain no raw request, response body or decoding cause. Each request emits an Effect debug log with the source, method and URL origin/path, dropping userinfo, query and fragment. Native HTTP spans redact query values too.

A client whose paths name people or their records by id, such as `/orders/12345/items`, sets `privatePath: true`. Its request log, its status failures and its span then show the path as `/REDACTED`, after the outside origin when the request names it, and keep the method and the host. The span records the response status and whether the exchange failed on a status or in transport, never a failure's message, and a status failure's `bodyExcerpt` loses the path and each segment `maskedPath` takes for an id, wherever they stand whole and also in decoded form, since outside APIs often repeat them in their error bodies; words such as `orders` stay, while a segment with a digit, such as `v1`, counts as an id. An excerpt that reads as JSON is scrubbed as JSON, so a numeric id goes even when the excerpt's re-serialised number is rounded; any other excerpt is scrubbed as text, so the scrubbed excerpt is for reading and need not be valid JSON. The error body is parsed from the excerpt, scrubbed in its keys, its strings and any number equal to a numeric id, and only then decoded through `errorSchema`; when the scrubbed body no longer decodes, the failure keeps its typed `ApiClientError` without `errorBody`. The span carries the trace context to the outside API and follows Effect's own client switches: `References.TracerEnabled`, `Tracer.DisablePropagation` and `HttpClient.TracerDisabledWhen` turn it and the trace headers off, and `HttpClient.TracerPropagationEnabled` only the headers, as they do for any client.

An integration that keeps its own request stack, because its API answers in a shape the client does not decode, bounds each exchange with `withinExchangeBudget(duration, onTimeout)` from `withinExchangeBudget.ts`, the combinator the client uses: it fails with `onTimeout()` when the exchange, its body included, outlasts `duration`. `DEFAULT_EXCHANGE_BUDGET` from the same module is the client's thirty-second default, for an integration whose API answers in seconds.

### Guarding a flaky outside API with a circuit breaker

When an outside API slows down or fails, every read waits for its timeout. Effect's `CircuitBreaker` from `effect/persistence` stops that: after a run of failures it rejects calls at once for its open time, then lets one call through as a probe and closes again when the probe succeeds. `makeApiClient` uses the `CircuitBreaker.CircuitBreaker` it finds in the Effect environment, with the source name as the circuit key:

```ts
import { Context, Effect, Layer, type Option, Schema } from "effect";
import { CircuitBreaker } from "effect/persistence";
import { type ApiClientError, makeApiClient } from "@shivaedev/http/apiClient.ts";

const Movie = Schema.Struct({ title: Schema.String });

class MovieSource extends Context.Service<
	MovieSource,
	{
		readonly movie: (id: number) => Effect.Effect<Option.Option<typeof Movie.Type>, ApiClientError>;
	}
>()("app/MovieSource") {}

const breaker = CircuitBreaker.layer({ tripPolicy: CircuitBreaker.consecutive(5), openDuration: "30 seconds" }).pipe(
	Layer.provide(CircuitBreaker.layerStoreMemory()),
);

const movieSource = Layer.effect(
	MovieSource,
	Effect.gen(function* () {
		const client = yield* makeApiClient({ source: "movies", schema: Movie, bodyLimit: 256 * 1024, cacheFor: "5 minutes" });
		return { movie: (id: number) => client.read(`https://api.example/movies/${id}`) };
	}),
).pipe(Layer.provide(breaker));
```

The breaker layer lives as long as the source's layer, and the application still provides the native `HttpClient`. The breaker sees the whole exchange, including the body and its time budget: a timed-out exchange and an answer with status 408, 500, 502, 503 or 504 count as failures. Other statuses, such as 400, and a `read` answered with 404 count as successes because the API answered; 429 is left to rate limiting and changes nothing. A rejected call fails with reason `circuit-open` and sends no request. With `onStoreError: "fail"`, a call whose breaker store cannot be reached fails with `circuit-store`. Keep the store in `layerStoreMemory()` for one process or use `layerStoreRedis` to share circuits between processes, and use one breaker policy per source key. A client built without a `CircuitBreaker` in its environment is not guarded.

For a native client you call directly, use Effect's `HttpClient.withCircuitBreaker` on the native client and `filterStatus` on top: `filterStatus(HttpClient.withCircuitBreaker(client, { breaker }))`. The breaker then classifies the native responses with `HttpClient.circuitBreakerClassifier`. Put the other way round, the breaker sees only the typed status failures of `filterStatus`, which the native classifier ignores, so the circuit never opens on a 503.

`optionalField(schema)` from `optionalField.ts` makes a Struct field optional and treats a field's decoding failure as an absent key. Valid values still decode normally. Use it for unreliable outside fields; required fields elsewhere in the payload still fail decoding.

`filterStatus(client)` passes 2xx responses through and fails other statuses with Schema tagged errors from `errors.ts`: `RemoteUnauthorized` (401), `RemoteForbidden` (403), `RemoteNotFound` (404), `RemoteGone` (410), `RemoteRateLimited` (429, or 503 carrying `Retry-After`) and `RemoteHttpError` for other statuses. Errors carry the method, the URL without userinfo, query string or fragment, the status and an optional `bodyExcerpt`, without headers. Their `message` reads `HTTP 400: POST api.example/token: {"error":"invalid_grant"}`, ending with the excerpt when there is one.

The excerpt is the remote's own explanation, read from the error response only, never from a 2xx answer. At most the first 2048 bytes are read; reading stops there and releases the rest of the body, and a cut drops its last partial word and ends with `…`. Whitespace runs collapse to one space. The text then passes through `redactText` from `@shivaedev/errors/sensitive.ts` with its default sensitive keys, so secrets such as `"access_token":"…"` values, also when the JSON is escaped inside a string as `\"access_token\":\"…\"`, and `Bearer` credentials read `<redacted>`. A body that is empty, not UTF-8 or contains control bytes has no excerpt. If the body fails, was already read, or has not ended or reached 2048 bytes within one second of Effect's clock, the status failure is reported without an excerpt. `RemoteRateLimited.retryAfter` is an optional UTC `DateTime`: delay-seconds use Effect's clock, and HTTP dates name the instant directly. Missing or invalid values leave it undefined. `parseRetryAfter(header, now)` exposes the same reading: Effect's `Headers.parseRetryAfter` parses the header, accepting all three HTTP date formats, and this function anchors the result to an instant. A date in the past stays as written, and a delay beyond `DateTime`'s range is undefined.

`checkStatus(response, options?)` from `checkStatus.ts` applies the same status mapping to an existing native response. `filterStatus(client, options?)` delegates to it. Both take the API client's `errorSchema`: a status failure whose excerpt decodes through it also carries `errorBody`, typed `unknown` on the error, with the same limits as on the API client. `excerptBytes` raises or lowers the 2048-byte excerpt for an API whose explanations run longer, such as a validation error tree; the same reading rules apply at that size. `url` replaces the request's origin and path that a status failure records, so a caller whose path holds a credential can record a label without it. Use `isRemoteStatusError(error)` from `errors.ts` to recognize any of these typed status failures.

`paginate(client, request)` follows quoted or unquoted `rel=next`, including headers with multiple links and relations, resolves relative links and stops at the last page. Taking one page sends one request. A next link on another origin fails with `PaginationLinkError` before that request is sent. Pagination disables automatic fetch redirects with `redirect: "error"`, preserving other fetch options from the current Effect context: a redirect fails through the native client's error channel before sending custom headers to its destination. Use direct page URLs and a client without redirect-following middleware. Links are parsed with Effect's `Headers.parseLink`.

`readBoundedBody(response, limit)` returns bytes; `readBoundedText` decodes UTF-8, and `readBoundedJson(response, limit, schema)` decodes JSON through the supplied Schema. The limit counts bytes exposed by the native client's `response.stream`, including decompressed bytes with `FetchHttpClient`. The reader does no decompression of its own; Node's native HTTP transport exposes encoded bytes. Responses with `Content-Encoding` are limited during streaming, without comparing their wire `Content-Length` to the limit. For unencoded responses, an oversized `Content-Length` fails before reading the body. Crossing the stream-byte limit fails with `ResponseBodyTooLarge`, carrying `limit`.

HEAD responses and statuses 204, 205 and 304 read as empty bytes or text, regardless of metadata lengths. JSON decoding still rejects empty input. Limits must be finite and nonnegative; NaN, either infinity and negative limits fail with `InvalidBodyLimit` from `errors.ts`, carrying `limit`. Zero accepts only an empty body.

### Reading request bodies on a native route

An Effect handler is a native `HttpRouter` route; it reads its body with `readBoundedBody()` from `server/boundedBody.ts` and Effect's `HttpIncomingMessage.MaxBodySize`. A library's Fetch API handler mounts through [`fetchRoute`](#serving-a-fetch-api-handler) instead, which bounds the body the same way. It reads the native `HttpServerRequest.HttpServerRequest` from the Effect environment and returns an `ArrayBuffer` without decoding the bytes:

```ts
import { ByteSize, Effect } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServerResponse } from "effect/http";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";

const routes = HttpRouter.add("POST", "/webhook", () =>
	readBoundedBody().pipe(
		Effect.map((body) => HttpServerResponse.uint8Array(new Uint8Array(body))),
		Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.bytes(64 * 1024)),
	),
);
```

Oversized `content-length` headers are rejected before reading. If `MaxBodySize` is undefined, the reader refuses before reading with `RequestBodyTooLarge` and `limit: 0`, including on routes mounted outside `appHost`. Native Effect owns body collection and connection cleanup after chunked overflow; connection reuse depends on its unread-body drain limit. `RequestBodyTooLarge` is a Schema tagged error with the string tag `"RequestBodyTooLarge"` and a numeric byte `limit`, without the request or its credentials. It implements Effect's `HttpServerRespondable` protocol, answering 413 with an RFC 9457 problem whose `detail` names the byte limit. Consume the body once through this reader and decode the result in the application.

### Serving a Fetch API handler

A library that answers a Fetch `Request` with a `Response`, such as an auth provider, mounts as a native route through `fetchRoute` from `server/fetchRoute.ts`. It is the one way to serve such a handler: it reads the body through `readBoundedBody`, resolves the client's address, and returns the handler's `Response` as the route's answer.

```ts
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { Effect } from "effect";
import { HttpRouter } from "effect/http";
import { fetchRoute } from "@shivaedev/http/server/fetchRoute.ts";

const transport = new WebStandardStreamableHTTPServerTransport();

const mcp = HttpRouter.add(
	"POST",
	"/mcp",
	fetchRoute((request) => Effect.promise(() => transport.handleRequest(request))),
);
```

`transport.handleRequest` is the MCP SDK's Fetch handler, answering for the `Server` connected to `transport`. A handler written in Effect is a native `HttpRouter` route that reads its body with `readBoundedBody` instead. The callback receives the Fetch `Request` and a `ClientAddress` with an `address` and a `source` of `"peer"` or `"forwarded"`. A GET or HEAD request reads no body; any other method reads it through `readBoundedBody`, so it needs `HttpIncomingMessage.MaxBodySize` like any bounded route and answers 413 beyond it before the handler runs. Interrupting the route, such as when the client disconnects, aborts `request.signal`, so a `fetch` the handler passed that signal to stops too.

The client address follows `HostClientAddress` from `server/HostClientAddress.ts`, a `Context.Reference` of `{ trustedProxy?, clientIpHeader? }` that trusts nothing by default. `@shivaedev/server`'s `appHost` provides it from `TRUSTED_PROXY` and `AUTH_CLIENT_IP_HEADER`; a route served elsewhere provides it with `Effect.provideService`. An untrusted peer's `forwarded`, `x-forwarded-for` and `x-real-ip` headers and the configured header are removed before the handler sees the request, and the address is the peer's. A trusted proxy's configured header, `x-forwarded-for` by default, yields the rightmost hop that is not a trusted proxy as a `forwarded` address, or the peer when there is none.

The same resolution is available on its own: `clientAddress({ trustedProxy?, clientIpHeader? })` from `server/clientAddress.ts` returns an Effect function that takes a request's mutable `Headers`, reads the transport peer from `HttpServerRequest` and answers the `ClientAddress`. `clientIpHeaderConfig` from the same module reads `AUTH_CLIENT_IP_HEADER` with the `x-forwarded-for` default, the setting both the application host and Better Auth use. `TrustedProxy` from `server/adapters/trustedProxy.ts` is the Schema for a comma-separated list of IPv4 or IPv6 addresses and CIDR ranges, and `proxyRanges` from `server/adapters/proxyRanges.ts` parses one into normalized ranges.

### Install and limits

Install `@shivaedev/http` with `effect` as its peer; it depends on `@shivaedev/errors` for redaction. The package has no root entry; import the module that defines the name.
