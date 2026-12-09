# @shivaedev/discord

Discord bot REST calls and gateway sessions for Effect applications. Keep tokens, failures and connection lifetimes in Effect instead of carrying a second asynchronous runtime in each app.

## Talk to Discord from your application

Send a message through the bot REST service and decode its response with your schema. The service waits when Discord rate limits the request.

```ts
import { Effect, Schema } from "effect";
import { DiscordRest } from "@shivaedev/discord/rest/service.ts";

const Posted = Schema.Struct({ id: Schema.String });

const posted = Effect.gen(function* () {
	const rest = yield* DiscordRest;
	return yield* rest
		.request("POST", "/channels/123/messages", { content: "The release is ready." })
		.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Posted)));
});
```

## Use the clients

REST and gateway share a redacted `DiscordToken`. A REST-only application provides only the REST Layer; the gateway also requires `DiscordRest`, because it reads Discord's session start limit before it identifies. Application channel choices, message rendering, permissions and event handlers stay in the application.

### Bot REST

Provide `layer` from `rest/layer.ts`, a native `HttpClient` and `DiscordToken.layer()`, which reads the bot token from `DISCORD_TOKEN` through Effect Config as a redacted value:

```ts
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { layer } from "@shivaedev/discord/rest/layer.ts";
import { DiscordToken } from "@shivaedev/discord/DiscordToken.ts";

const restLayer = layer.pipe(Layer.provide(FetchHttpClient.layer), Layer.provide(DiscordToken.layer()));
```

`DiscordToken.layer` is the one way to provide the token. An application whose variable has another name passes that `Config`, such as `DiscordToken.layer(Config.Redacted("BOT_TOKEN"))`, and a story passes `Config.succeed(Redacted.make("story-token"))`. When the configured variable is missing or empty, building the Layer fails with `Config.ConfigError` naming it, before the bot sends any request.

The composed REST Layer provides `DiscordRest` from `rest/service.ts` and its `DiscordRestLimits` dependency. Its registration chooses their lifetime: share one build for a bot, or build a fresh Layer for independent pacing state. Operations yield the HTTP client, token, config and limits from the environment; REST initializer state owns one queue per route and major identifier, and the limits service owns the bucket maps and reset times.

`DiscordRest.request(method, path, body?, options?)` is the one way to call Discord's REST API. It returns the parsed JSON as `unknown`, and a 204 response returns `undefined`; decode it with your schema through `Schema.decodeUnknownEffect`, whose failure stays in the error channel. Paths start with `/` and are relative to Discord's API v10 base. Request bodies use native HTTP JSON encoding, and response reads use `@shivaedev/http` with a 1 MiB limit that `options.maxBodyBytes` replaces for one call; a larger answer fails with `ResponseBodyTooLarge`.

One service instance runs one call at a time for each route and major identifier, so a call Discord holds on one channel leaves another channel free. It tracks Discord's bucket ids, major channel/guild identifiers, remaining count and relative reset time. An exhausted bucket delays the next matching call. A 429 reads Discord's `retry_after` seconds and `global` flag, releases the response, waits on Effect's clock and retries up to three times. Exhaustion fails with `RemoteRateLimited` from `@shivaedev/http/errors.ts`, carrying the method, the request URL, status 429 and, as `retryAfter`, the instant on Effect's clock that Discord's final `retry_after` names. A `global` limit also delays the next call to every other route except an interaction callback, which Discord exempts from the global limit; each interaction's callback also has its own queue and bucket, so one held answer leaves another interaction's answer free. Each exchange, from sending the request to reading its body, has ten seconds; one that takes longer fails with `DiscordTransportError` and releases the service for the next call, while the rate-limit wait before it does not count. A `DELETE`, `GET`, `HEAD`, `PATCH` or `PUT` that fails with a 5xx status or a transport failure is retried up to three times on [`backoff` from `@shivaedev/errors/backoff.ts`](https://github.com/ShivaeDev/platform/blob/main/packages/errors/README.md#retrying-a-transient-failure) from half a second; a `POST` is not retried, because repeating it could create a second message. Transport failures, including a body cut off mid-read, also become `DiscordTransportError`. It carries the `method` and the API `url` with any webhook or interaction token replaced by `:token`, and its `cause` is Effect's serializable `HttpClientErrorSchema` with the failure's kind and underlying cause but without the request, so neither its message, its JSON nor its cause chain holds the token. Other HTTP statuses retain `@shivaedev/http`'s typed failures; when Discord's answer decodes as `DiscordErrorBody` from `DiscordErrorBody.ts` (`code`, `message` and the nested `errors` tree), the failure carries it as `errorBody`, read from a 16 KiB excerpt so the tree fits. Rate-limit buckets are keyed by route with ids replaced and webhook and interaction tokens dropped, so no token is kept in the limits state. A status failure and `RemoteRateLimited` record the API URL with a webhook or interaction token replaced by `:token`, and a call whose path holds such a token sends no HTTP client span, because Effect's client span records the full URL. An interrupted call gives up its turn, whether it is waiting for the call ahead of it or for a rate-limit reset, and the next call proceeds.

Each call is traced as `DiscordRest.request`, which holds `DiscordRestLimits.wait`, the HTTP client's span and `DiscordRestLimits.observe`.

### Gateway sessions

Provide `DiscordGateway.layer`, the REST Layer, the same token, `DiscordConfig` with your intents and `webSocketLayer` from `webSocketLayer.ts`. `DiscordConfig` defaults to Discord's API and gateway endpoints with zero intents; overriding it supplies all three fields: `apiUrl`, `gatewayUrl` and `intents`.

```ts
import { Effect } from "effect";
import { DiscordGateway } from "@shivaedev/discord/gateway/service.ts";

const listen = Effect.gen(function* () {
	const gateway = yield* DiscordGateway;
	yield* gateway.run((event) => Effect.log(event.type, event.data));
});
```

`run(handler)` owns a scoped connection until interrupted or failed. Dispatches expose `type`, `sequence` and `data`; applications decode event data with their schemas. A dropped connection, a reconnect request, a missed heartbeat acknowledgement or a malformed gateway envelope reconnects to the resume URL and sends the retained session id and last sequence; when the client ends the connection itself it closes with code 4000, so Discord keeps the session. An invalid session closes with code 1000 and starts a fresh identify. Before each fresh identify the gateway reads `session_start_limit` from `GET /gateway/bot` and, when no starts remain, waits Discord's `reset_after` on Effect's clock; when that read still fails after the REST client's retries, the gateway logs a warning naming the failure and identifies anyway. Each reconnect logs a warning carrying the close code, then waits on [`backoff` from `@shivaedev/errors/backoff.ts`](https://github.com/ShivaeDev/platform/blob/main/packages/errors/README.md#retrying-a-transient-failure) from one second up to one minute, whose jitter also applies at the cap, so a wait there can last up to 72 seconds; the backoff starts over once Discord answers with `READY` or `RESUMED`. Fatal token and configuration closes fail with `DiscordGatewayClosed`, carrying the close code. Interruption releases the socket. A `HELLO` or `READY` the client cannot use fails with `DiscordGatewayProtocolError`. `run` is traced as `DiscordGateway.run`, with the `GET /gateway/bot` request and one `Discord.gatewayConnection` child span per socket session.

### Story kits and installation

The stateful provider fake is shipped by `@shivaedev/test-kits/discord/fake.ts`, outside the runtime package. Acquire `fakeDiscord()` in a scope: `server` is a loopback HTTP provider with message creation, editing, history and deletion; `gateway.transport` supplies the native socket boundary. Its controls can dispatch events, drop connections or invalidate sessions. Resume replays events emitted while disconnected. Compose it into your application's story kit and keep the real Discord services running.

Install `@shivaedev/discord` and `effect`. The built-in socket adapter uses the runtime's global WebSocket. This client runs a single gateway session; sharding and application-specific MCP tools belong to their consumers.
