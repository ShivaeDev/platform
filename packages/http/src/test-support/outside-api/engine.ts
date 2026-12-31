import { type Duration, Effect, Layer, References, Schema } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import type { FakeHttpHold } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { type ApiClient, type ApiClientError, makeApiClient } from "#apiClient.ts";
import type { RemoteStatusError } from "#errors.ts";
import { Outages } from "#lastingOutage.ts";
import { optionalField } from "#optionalField.ts";
import { type OwnKey, reportRefusedKey } from "#reportRefusedKey.ts";
import { foodServer } from "#test/outside-api/foodServer.ts";

export const BODY_LIMIT = 1000;

export const Food = Schema.Struct({ energy: optionalField(Schema.Number), name: Schema.String });
export const Refusal = Schema.Struct({ error: Schema.String });

interface Settings {
	breaker?: CircuitBreaker.CircuitBreaker;
	cacheFor?: Duration.Input;
	readonly ownKeys: Map<string, OwnKey>;
	timeout: Duration.Input | undefined;
}

export const createEngine = Effect.fnUntraced(function* () {
	const api = yield* foodServer;
	const http = yield* HttpClient.HttpClient.pipe(Effect.provide(FetchHttpClient.layer));
	const logs = yield* logRecorder;
	const tracing = yield* spanRecorder;
	const recording = Layer.mergeAll(logs.layer, Layer.succeed(References.MinimumLogLevel, "All"), Layer.succeed(Outages, new Map()), tracing.layer);
	const settings: Settings = { ownKeys: new Map(), timeout: "5 seconds" };
	const clients = new Map<string, ApiClient<typeof Refusal.Type>>();
	const failures: (ApiClientError | RemoteStatusError)[] = [];
	const silences = new Map<string, FakeHttpHold>();
	const clientOf = Effect.fnUntraced(function* (source: string) {
		const built = clients.get(source);
		if (built !== undefined) {
			return built;
		}
		const { breaker, cacheFor, ownKeys, timeout } = settings;
		const ownKey = ownKeys.get(source);
		const build = makeApiClient({ bodyLimit: BODY_LIMIT, cacheFor, errorSchema: Refusal, source, timeout }).pipe(
			Effect.provideService(HttpClient.HttpClient, ownKey === undefined ? http : reportRefusedKey(http, ownKey)),
			Effect.provide(recording),
		);
		const client = yield* breaker === undefined ? build : Effect.provideService(build, CircuitBreaker.CircuitBreaker, breaker);
		clients.set(source, client);
		return client;
	});
	return { api, clientOf, failures, http, logs, recording, settings, silences, spans: tracing.spans };
});

export type Engine = Effect.Success<ReturnType<typeof createEngine>>;
