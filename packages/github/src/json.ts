import { Effect, Schema } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import type { CachedResponse } from "#cache.ts";
import type { GitHubResponse } from "#GitHubResponse.ts";

export const decodeJson = Effect.fnUntraced(function* <TSchema extends Schema.Constraint>(entry: CachedResponse, schema: TSchema) {
	if (entry.status === HttpStatus.fromLiteral("NoContent")) {
		return yield* Schema.decodeUnknownEffect(schema)(undefined);
	}
	const cached = entry.decoded.get(schema);
	if (entry.decoded.has(schema) && Schema.is(schema)(cached)) {
		return cached;
	}
	const value = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(schema))(new TextDecoder().decode(entry.bytes));
	entry.decoded.set(schema, value);
	return value;
});

export function jsonResponse(entry: CachedResponse): GitHubResponse {
	return { decode: (schema) => decodeJson(entry, schema) };
}
