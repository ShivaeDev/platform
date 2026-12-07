import { DateTime, Deferred, Effect, Fiber, Layer, Logger, References, Schema, Tracer } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import type { FakeHttpHold } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { optionalField } from "#optionalField.ts";
import { makeReadClient, type ReadClientError } from "#readClient.ts";
import { createClientEngine } from "#test/http-client/engine.ts";

const Food = Schema.Struct({ energy: optionalField(Schema.Number), name: Schema.String });
// The misconfigured source is built with a negative body limit, which its reads refuse. Only tmdb, tmdb-unshared and
// withings are built with a circuit breaker in their environment; tmdb-unshared's breaker store cannot be reached.
// Withings is built without cache options, so none of its calls are cached.
const SOURCES = [
	["food", 64],
	["usda", 64],
	["misconfigured", -1],
	["tmdb", 64],
	["tmdb-unshared", 64],
	["withings", 64],
] as const;
type Source = (typeof SOURCES)[number][0];

export const readApis = storyKit({
	clock: "test",
	*create() {
		const engine = yield* createClientEngine();
		engine.replies.body = { body: { name: "paper" } };
		const logs: unknown[] = [];
		const spans: Tracer.NativeSpan[] = [];
		const recording = Layer.mergeAll(
			Logger.layer([
				Logger.make(({ fiber, message, cause }) => {
					logs.push({ annotations: fiber.getRef(References.CurrentLogAnnotations), cause, message });
				}),
			]),
			Layer.succeed(References.MinimumLogLevel, "All"),
			Layer.succeed(
				Tracer.Tracer,
				Tracer.make({
					span: (options) => {
						const span = new Tracer.NativeSpan(options);
						spans.push(span);
						return span;
					},
				}),
			),
		);
		const breaker = yield* CircuitBreaker.make({ openDuration: "30 seconds", tripPolicy: CircuitBreaker.consecutive(2) }).pipe(
			Effect.provide(CircuitBreaker.layerStoreMemory()),
		);
		const storeUnreachable = new CircuitBreaker.CircuitBreakerError({
			reason: new CircuitBreaker.CircuitBreakerStoreError({ message: "the breaker store cannot be reached" }),
		});
		const unsharedBreaker = yield* CircuitBreaker.make({
			onStoreError: "fail",
			openDuration: "30 seconds",
			tripPolicy: CircuitBreaker.consecutive(2),
		}).pipe(
			Effect.provide(
				Layer.succeed(CircuitBreaker.CircuitBreakerStore)({
					admit: () => Effect.fail(storeUnreachable),
					record: () => Effect.fail(storeUnreachable),
					state: () => Effect.fail(storeUnreachable),
				}),
			),
		);
		const withingsBreaker = yield* CircuitBreaker.make({ openDuration: "30 seconds", tripPolicy: CircuitBreaker.consecutive(2) }).pipe(
			Effect.provide(CircuitBreaker.layerStoreMemory()),
		);
		const breakers: Partial<Record<Source, CircuitBreaker.CircuitBreaker>> = {
			tmdb: breaker,
			"tmdb-unshared": unsharedBreaker,
			withings: withingsBreaker,
		};
		const clients = yield* Effect.forEach(SOURCES, ([source, bodyLimit]) => {
			const cache = source === "withings" ? {} : ({ capacity: 2, timeToLive: "1 minute" } as const);
			const build = makeReadClient({ bodyLimit, schema: Food, source, timeout: "5 seconds", ...cache }).pipe(
				Effect.provideService(HttpClient.HttpClient, engine.rawClient()),
				Effect.provide(recording),
			);
			const guard = breakers[source];
			return guard === undefined ? build : build.pipe(Effect.provideService(CircuitBreaker.CircuitBreaker, guard));
		});
		const pending: {
			answer?: typeof Food.Type | string;
			excerpt?: string | undefined;
			hold?: FakeHttpHold;
			phase?: "headers" | "body";
			read?: Fiber.Fiber<typeof Food.Type | string>;
		} = {};
		return { ...engine, clients, logs, pending, recording, spans };
	},
	name: "outside read APIs",
	stages: ["routes"],
	verbs: ({ clients, lifecycle, logs, pending, recording, remote, replies, spans }, story) => {
		remote.narrate(story.tell);
		function clientOf(source: Source) {
			return clients[SOURCES.findIndex(([name]) => name === source)];
		}
		// A cached client logs in the context it was built in, an uncached one in its caller's; both record here.
		function settled(call: Effect.Effect<typeof Food.Type, ReadClientError>) {
			return call.pipe(
				Effect.provide(recording),
				Effect.catchTag("ReadClientError", (error) =>
					Effect.sync(() => {
						pending.excerpt = error.bodyExcerpt;
						const status = error.status === undefined ? "" : ` ${error.status}`;
						const until = error.retryAfter === undefined ? "" : ` until ${DateTime.formatIso(error.retryAfter)}`;
						return `${error.source}: ${error.reason}${status}${until}`;
					}),
				),
				Effect.tap((answer) =>
					Effect.sync(() => {
						pending.answer = answer;
					}),
				),
			);
		}
		function read(source: Source = "food", query = "private search") {
			story.tell(`${source} searches for ${query}`);
			const client = clientOf(source);
			return client === undefined ? Effect.die("No read client was built") : settled(client.get(`${remote.url}/body?q=${encodeURIComponent(query)}`));
		}
		return {
			answer: () => Effect.sync(() => pending.answer),
			circuitOpenTimePasses: () => {
				story.tell("the circuit's thirty-second open time passes");
				return passes("30 seconds", Effect.void);
			},
			deadlinePasses: () => {
				story.tell("the five-second read deadline passes");
				return pending.read === undefined ? Effect.die("Start a read first") : passes("5 seconds", Fiber.join(pending.read));
			},
			failureExcerpt: () => Effect.sync(() => pending.excerpt ?? "no excerpt"),
			outsideApiAnswers: (body: unknown, status = 200) => {
				story.tell(`the outside API now answers with HTTP ${status} and ${JSON.stringify(body)}`);
				return Effect.sync(() => {
					replies.body = { body, status };
				});
			},
			read,
			readTimesOut: (source: Source) =>
				Effect.gen(function* () {
					const reading = yield* read(source).pipe(Effect.forkScoped);
					yield* untilTimer("5 seconds");
					story.tell("the five-second read deadline passes");
					return yield* passes("5 seconds", Fiber.join(reading));
				}),
			recordedLogs: () => Effect.sync(() => logs),
			recordedLogText: () => Effect.sync(() => JSON.stringify(logs)),
			recordedSpans: () => Effect.sync(() => spans.map(({ attributes }) => Object.fromEntries(attributes))),
			refreshesToken: (source: Source = "withings") => {
				story.tell(`${source} refreshes its access token with a form POST`);
				const client = clientOf(source);
				const request = HttpClientRequest.post(`${remote.url}/oauth2/token`).pipe(
					HttpClientRequest.bodyUrlParams({ "grant_type": "refresh_token", "refresh_token": "private-refresh" }),
				);
				return client === undefined ? Effect.die("No read client was built") : settled(client.send(request));
			},
			remoteUrl: () => Effect.succeed(remote.url),
			searches: () => Effect.sync(() => remote.requests.filter(({ method }) => method === "GET").map(({ query }) => query.get("q"))),
			startRead: () => {
				story.tell("the client starts a read the remote has withheld");
				return Effect.gen(function* () {
					pending.read = yield* read().pipe(Effect.forkScoped);
					yield* untilTimer("5 seconds");
					if (pending.hold === undefined) {
						return yield* Effect.die("Withhold a read before starting it");
					}
					yield* pending.hold.waiting;
					if (pending.phase === "body") {
						yield* Deferred.await(lifecycle.current.started);
					}
				});
			},
			timeToLivePasses: () => {
				story.tell("the one-minute success cache lifetime passes");
				return passes("1 minute", Effect.void);
			},
			tokenRequests: () =>
				Effect.sync(() => remote.requests.filter(({ path }) => path === "/oauth2/token").map(({ body, method }) => `${method} ${body.toString()}`)),
		};
	},
});

export function outsideReply(body: unknown, status = 200, headers?: Readonly<Record<string, string>>) {
	const named = headers === undefined ? "" : ` and headers ${JSON.stringify(headers)}`;
	return readApis.trait("routes", `the outside API answers with HTTP ${status} and ${JSON.stringify(body)}${named}`, ({ replies }) => {
		replies.body = headers === undefined ? { body, status } : { body, headers, status };
	});
}

export function withheldRead(phase: "headers" | "body") {
	return readApis.trait("routes", `the remote withholds the response ${phase}`, function* ({ pending, remote }) {
		pending.phase = phase;
		pending.hold = yield* phase === "headers" ? remote.hold("body") : remote.stall("body");
	});
}
