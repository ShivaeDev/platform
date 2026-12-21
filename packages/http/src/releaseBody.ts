import { Effect, Stream } from "effect";
import type { HttpClientResponse } from "effect/http";

// Opening the body's stream and closing its scope lets go of the connection without waiting for bytes the caller does not want.
export function releaseBody(response: HttpClientResponse.HttpClientResponse) {
	return Effect.asVoid(Effect.scoped(Stream.toPull(response.stream)));
}
