import { Config, Context, Effect, Layer, Redacted, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import type { HttpMethod } from "effect/http/HttpMethod";
import { DiscordConfig } from "@shivaedev/discord/DiscordConfig.ts";
import { DiscordToken } from "@shivaedev/discord/DiscordToken.ts";
import { DiscordRest } from "@shivaedev/discord/rest/service.ts";
import { fakeDiscord } from "#discord/fake.ts";

const Refusal = Schema.fromJsonString(Schema.Struct({ code: Schema.Number, message: Schema.String }));

export const fakeWithClient = Effect.fnUntraced(function* () {
	const fake = yield* fakeDiscord();
	const context = yield* Layer.build(
		DiscordRest.layer.pipe(
			Layer.provide([
				FetchHttpClient.layer,
				Layer.succeed(DiscordConfig)({ apiUrl: fake.server.url, gatewayUrl: "wss://gateway.discord.test", intents: 513 }),
				DiscordToken.layer(Config.succeed(Redacted.make("story-discord-token"))),
			]),
		),
	);
	function refusal(error: { readonly bodyExcerpt?: string; readonly status: number }) {
		return Effect.succeed({ refused: error.status, ...Schema.decodeUnknownSync(Refusal)(error.bodyExcerpt) });
	}
	return {
		...fake,
		call: (method: HttpMethod, path: string, body?: unknown) =>
			Context.get(context, DiscordRest)
				.request(method, path, body)
				.pipe(Effect.catchTags({ RemoteForbidden: refusal, RemoteHttpError: refusal, RemoteNotFound: refusal })),
	};
});
