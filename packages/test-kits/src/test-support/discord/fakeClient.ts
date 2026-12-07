import { Config, Context, Effect, Layer, Queue, Redacted, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import type { HttpMethod } from "effect/http/HttpMethod";
import { DiscordConfig } from "@shivaedev/discord/DiscordConfig.ts";
import { DiscordToken } from "@shivaedev/discord/DiscordToken.ts";
import { GatewayTransport } from "@shivaedev/discord/GatewayTransport.ts";
import { DiscordGateway } from "@shivaedev/discord/gateway/service.ts";
import type { GatewayDispatch } from "@shivaedev/discord/gatewayProtocol.ts";
import { request } from "@shivaedev/discord/request.ts";
import { layer as restLayer } from "@shivaedev/discord/rest/layer.ts";
import { DiscordRest } from "@shivaedev/discord/rest/service.ts";
import { fakeDiscord } from "#discord/fake.ts";

const Refusal = Schema.fromJsonString(Schema.Struct({ code: Schema.Number, message: Schema.String }));

export const fakeWithClient = Effect.fnUntraced(function* () {
	const fake = yield* fakeDiscord();
	const context = yield* Layer.build(
		DiscordGateway.layer.pipe(
			Layer.provideMerge(restLayer),
			Layer.provide(
				Layer.mergeAll(
					FetchHttpClient.layer,
					Layer.succeed(DiscordConfig)({ apiUrl: fake.server.url, gatewayUrl: "wss://gateway.discord.test", intents: 513 }),
					DiscordToken.layer(Config.succeed(Redacted.make("story-discord-token"))),
					Layer.succeed(GatewayTransport)(fake.gateway.transport),
				),
			),
		),
	);
	const events = yield* Queue.unbounded<GatewayDispatch>();
	return { ...fake, context, events };
});

type Engine = Effect.Success<ReturnType<typeof fakeWithClient>>;

export function clientCalls(engine: Engine, tell: (line: string) => void) {
	function refusal(error: { readonly bodyExcerpt?: string; readonly status: number }) {
		return Effect.succeed({ refused: error.status, ...Schema.decodeUnknownSync(Refusal)(error.bodyExcerpt) });
	}
	return {
		call: (method: HttpMethod, path: string, body?: unknown) =>
			request(method, path, Schema.Unknown, body).pipe(
				Effect.provideService(DiscordRest, Context.get(engine.context, DiscordRest)),
				Effect.catchTags({ RemoteForbidden: refusal, RemoteHttpError: refusal, RemoteNotFound: refusal }),
			),
		connect: () =>
			Effect.gen(function* () {
				tell("the bot connects to the Discord gateway");
				yield* Context.get(engine.context, DiscordGateway)
					.run((event) => Queue.offer(engine.events, event).pipe(Effect.asVoid))
					.pipe(Effect.forkScoped);
				return (yield* Queue.take(engine.events)).data;
			}),
		nextEvent: () => Queue.take(engine.events),
	};
}
