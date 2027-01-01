import { Effect, Schema, Stream } from "effect";
import type { HttpClientError, HttpClientResponse } from "effect/http";
import { ResponseBodyTooLarge } from "#errors.ts";
import { releaseBody } from "#releaseBody.ts";

export const readBoundedBody = Effect.fnUntraced(function* (response: HttpClientResponse.HttpClientResponse, limit: number) {
	const length = response.headers["content-length"];
	if (response.headers["content-encoding"] === undefined && length !== undefined && Number(length) > limit) {
		yield* releaseBody(response);
		return yield* new ResponseBodyTooLarge({ limit });
	}
	return yield* response.stream.pipe(
		// A client without a limit passes Infinity, which is no ByteSize.
		Stream.limitBytes(Math.min(limit, Number.MAX_SAFE_INTEGER), () =>
			Stream.fail<HttpClientError.HttpClientError | ResponseBodyTooLarge>(new ResponseBodyTooLarge({ limit })),
		),
		Stream.mkUint8Array,
		// The fetch client fails to open the body of an answer that has none, such as an HTTP 204.
		Effect.catchIf(
			(error) => error._tag === "HttpClientError" && error.reason._tag === "EmptyBodyError",
			() => Effect.succeed(new Uint8Array()),
		),
	);
});

export function readBoundedText(response: HttpClientResponse.HttpClientResponse, limit: number) {
	return Effect.map(readBoundedBody(response, limit), (bytes) => new TextDecoder().decode(bytes));
}

export function readBoundedJson<TSchema extends Schema.Constraint>(response: HttpClientResponse.HttpClientResponse, limit: number, schema: TSchema) {
	return Effect.flatMap(readBoundedText(response, limit), Schema.decodeUnknownEffect(Schema.fromJsonString(schema)));
}
