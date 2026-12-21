import { Effect, Option } from "effect";
import { FetchHttpClient, type HttpClientResponse } from "effect/http";
import { releaseBody } from "#releaseBody.ts";

// Fetch follows a redirect by default, often as a GET to a login page that answers 200, and a command that never ran would look accepted.
export const accepted = Effect.fnUntraced(function* (response: Effect.Effect<HttpClientResponse.HttpClientResponse, unknown>) {
	const init = Option.getOrElse(yield* Effect.serviceOption(FetchHttpClient.RequestInit), () => ({}));
	const answer = yield* Effect.provideService(response, FetchHttpClient.RequestInit, { ...init, redirect: "manual" });
	yield* releaseBody(answer);
});
