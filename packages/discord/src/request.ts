import { Effect, Schema } from "effect";
import type { HttpMethod } from "effect/http/HttpMethod";
import { DiscordRest } from "#rest/service.ts";

export const request = Effect.fn("Discord.request")(function* <TSchema extends Schema.ConstraintDecoder<unknown>>(
	method: HttpMethod,
	path: string,
	schema: TSchema,
	body?: unknown,
) {
	const rest = yield* DiscordRest;
	return yield* Schema.decodeUnknownEffect(schema)(yield* rest.request(method, path, body));
});
