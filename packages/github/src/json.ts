import { Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { CachedResponse } from "#cache.ts";
import type { GitHubResponse } from "#GitHubResponse.ts";

export const decodeJson = Effect.fnUntraced(function* <TSchema extends Schema.Constraint>(entry: CachedResponse, schema: TSchema) {
	if (entry.status === HttpStatus.fromLiteral("NoContent")) {
		return yield* Schema.decodeUnknownEffect(schema)(undefined);
	}
	return yield* Schema.decodeUnknownEffect(Schema.fromJsonString(schema))(new TextDecoder().decode(entry.bytes));
});

export function jsonResponse(entry: CachedResponse): GitHubResponse {
	return { decode: (schema) => decodeJson(entry, schema) };
}
