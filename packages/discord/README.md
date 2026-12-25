# @shivaedev/discord

Runs a Discord bot in an Effect application. It calls Discord's REST API at the pace that Discord allows, and holds the live connection over which the bot hears what happens.

```ts
import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { DiscordToken } from "@shivaedev/discord/DiscordToken.ts";
import { DiscordRest } from "@shivaedev/discord/rest/service.ts";

const Message = Schema.Struct({ id: Schema.String });

export const announce = Effect.fn("announce")(function* (channelId: string, content: string) {
	const rest = yield* DiscordRest;
	const answer = yield* rest.request("POST", `/channels/${channelId}/messages`, { content });
	return yield* Schema.decodeUnknownEffect(Message)(answer);
});

export const restLayer = DiscordRest.layer.pipe(Layer.provide(FetchHttpClient.layer), Layer.provide(DiscordToken.layer()));
```

`request` takes any path of [Discord's API](https://docs.discord.com/developers/reference) and gives the answer as unknown data for your Schema, or `undefined` when Discord answers without a body.

`DiscordToken.layer()` reads the bot's token from `DISCORD_TOKEN`. For another variable, write `DiscordToken.layer(Config.Redacted("BOT_TOKEN"))`. An application without it does not start.

**Provide `restLayer` once for a bot.** It remembers Discord's limits, and a second one would run into them.

## When Discord makes you wait or fails

Calls of one kind to one channel, such as new messages, go out one after the other, and other channels do not wait for them. When a limit is used up, the next call waits by itself until Discord allows it. No token of a webhook or an interaction reaches an error or a trace.

| It fails with                                                                                                                                       | What happened                                                                                                                                                                                |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `RemoteRateLimited`                                                                                                                                 | Discord refused four times in a row. `retryAfter` says when to come back.                                                                                                                    |
| `DiscordTransportError`                                                                                                                             | No whole answer came within ten seconds, or the connection broke.                                                                                                                            |
| `RemoteNotFound`, `RemoteForbidden` or another class from [`@shivaedev/http`](https://github.com/ShivaeDev/platform/tree/main/packages/http#readme) | Discord refused the call. Read `errorBody` with the Schema `DiscordErrorBody` from `@shivaedev/discord/DiscordErrorBody.ts`: it has the code and message, and names the field that is wrong. |

A call that failed because of the connection or because Discord is down is tried three more times. **A `POST` is not,** because the message may have arrived and would stand there twice.

## Hear what happens

```ts
import { Effect, Layer } from "effect";
import { DiscordConfig } from "@shivaedev/discord/DiscordConfig.ts";
import { DiscordToken } from "@shivaedev/discord/DiscordToken.ts";
import { DiscordGateway } from "@shivaedev/discord/gateway/service.ts";
import { webSocketLayer } from "@shivaedev/discord/webSocketLayer.ts";

const GUILD_MESSAGES = 1 << 9;

const listen = Effect.gen(function* () {
	const gateway = yield* DiscordGateway;
	yield* gateway.run((event) => Effect.log(event.type, event.data));
});

const config = Layer.succeed(DiscordConfig, {
	apiUrl: "https://discord.com/api/v10",
	gatewayUrl: "wss://gateway.discord.gg",
	intents: GUILD_MESSAGES,
});

const bot = listen.pipe(Effect.provide(DiscordGateway.layer.pipe(Layer.provide([restLayer, webSocketLayer, DiscordToken.layer(), config]))));
```

`intents` says [which events](https://docs.discord.com/developers/events/gateway#gateway-intents) Discord sends; without any, the bot hears almost nothing. `event.data` is unknown data for your Schema.

Your function gets one event at a time, in order, and may take as long as it needs. It handles its own failures. `run` goes on until you interrupt it. When the connection breaks, it connects again and gets what it missed, as long as Discord still has it. It ends only with `DiscordGatewayClosed`, when Discord refuses the token or the intents, or with `DiscordGatewayProtocolError`, when Discord's greeting makes no sense.

One process holds one connection. There is no sharding for a bot that is in thousands of servers.

## Test it

`fakeDiscord` from `@shivaedev/test-kits/discord/fake.ts` is a Discord on your machine, with servers, channels and messages, that your real bot talks to. [Its guide](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/discord.md) shows how somebody writes to the bot, and how the connection breaks.

## Install

```sh
pnpm add @shivaedev/discord effect
```
