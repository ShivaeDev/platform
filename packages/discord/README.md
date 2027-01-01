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

`request` takes any path of [Discord's API](https://docs.discord.com/developers/reference) and gives the answer as unknown data for your Schema, or `undefined` when Discord answers without a body. `DiscordToken.layer()` reads the bot's token from `DISCORD_TOKEN`.

**Provide `restLayer` once for a bot.** It remembers Discord's limits, and a second one would run into them.

## When Discord makes you wait or fails

When a limit is used up, the next call waits by itself until Discord allows it. So a call can take long, and you build no pause of your own.

A call that failed because of the connection or because Discord is down is tried three more times. **A `POST` is not,** because the message may have arrived and would stand there twice.

What Discord refuses fails with a class from `@shivaedev/http/errors.ts`, such as `RemoteForbidden`. Read its `errorBody` with the Schema `DiscordErrorBody` from `@shivaedev/discord/DiscordErrorBody.ts`: it has Discord's code and message, and names the field that is wrong.

## Hear what happens

```ts
import { Effect, Layer } from "effect";
import { DiscordToken } from "@shivaedev/discord/DiscordToken.ts";
import { DiscordGateway } from "@shivaedev/discord/gateway/service.ts";

const GUILD_MESSAGES = 1 << 9;

const listen = Effect.gen(function* () {
	const gateway = yield* DiscordGateway;
	yield* gateway.run(GUILD_MESSAGES, (event) => Effect.log(event.type, event.data));
});

const bot = listen.pipe(Effect.provide(DiscordGateway.layer.pipe(Layer.provide([restLayer, DiscordToken.layer()]))));
```

The first argument says [which events](https://docs.discord.com/developers/events/gateway#gateway-intents) Discord sends. Clicked buttons and slash commands arrive always. `event.data` is unknown data for your Schema.

Your function gets one event at a time, in order, and the next one waits for it. **Discord drops a click that nobody answers within three seconds**, so start work that can take longer in its own fiber.

`run` goes on until you interrupt it and connects again by itself. It ends only when Discord refuses the token or the intents.

One process holds one connection. There is no sharding for a bot that is in thousands of servers.

## Test it

`fakeDiscord` from `@shivaedev/test-kits/discord/fake.ts` is a Discord on your machine, with servers, channels and messages, that your real bot talks to. [Its guide](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/discord.md) shows how somebody writes to the bot, and how the connection breaks.

## Install

```sh
pnpm add @shivaedev/discord effect
```
