import { DateTime, Deferred, type Duration, Effect, Fiber, Layer, Option, References, Schema } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import type { FakeHttpHold } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { type ApiClientError, makeApiClient } from "#apiClient.ts";
import { optionalField } from "#optionalField.ts";
import { createClientEngine } from "#test/http-client/engine.ts";
import { OrderError } from "#test/http-client/OrderError.ts";
import { promotionVerbs } from "#test/http-client/promotionVerbs.ts";
import { switched, type TracingSwitch } from "#test/http-client/switched.ts";

const Food = Schema.Struct({ energy: optionalField(Schema.Number), name: Schema.String });
const OauthError = Schema.Struct({ error: Schema.String, refreshToken: Schema.optionalKey(Schema.String) }).pipe(
	Schema.encodeKeys({ refreshToken: "refresh_token" }),
);
// The misconfigured source is built with a negative body limit, which its reads refuse. Only tmdb, tmdb-unshared and
// withings are built with a circuit breaker in their environment; tmdb-unshared's breaker store cannot be reached.
// Withings is built without a cache, so none of its calls are cached, and untimed without a timeout, so the client's default
// exchange budget applies. Orders and relative-orders keep their paths private; relative-orders sends paths its client prefixes with the outside origin. Barcodes are built apart from SOURCES with their own breaker. The oauth client decodes OAuth error answers.
const SOURCES = [
	["food", 64],
	["usda", 64],
	["misconfigured", -1],
	["tmdb", 64],
	["tmdb-unshared", 64],
	["withings", 64],
	["untimed", 64],
	["orders", 64],
	["relative-orders", 64],
] as const;
type Source = (typeof SOURCES)[number][0];

export const readApis = storyKit({
	clock: "test",
	*create() {
		const engine = yield* createClientEngine();
		engine.replies.body = { body: { name: "paper" } };
		const logs = yield* logRecorder;
		const tracing = yield* spanRecorder;
		const spans = tracing.spans;
		const recording = Layer.mergeAll(logs.layer, Layer.succeed(References.MinimumLogLevel, "All"), tracing.layer);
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
			const cache = source === "withings" || source === "untimed" ? {} : ({ cacheFor: "1 minute" } as const);
			const timeout = source === "untimed" ? {} : ({ timeout: "5 seconds" } as const);
			const http =
				source === "relative-orders"
					? engine.rawClient().pipe(HttpClient.mapRequestInput(HttpClientRequest.prependUrl(engine.remote.url)))
					: engine.rawClient();
			const orders = source.endsWith("orders") ? ({ errorSchema: OrderError, privatePath: true } as const) : {};
			const build = makeApiClient({ bodyLimit, schema: Food, source, ...cache, ...orders, ...timeout }).pipe(
				Effect.provideService(HttpClient.HttpClient, http),
				Effect.provide(recording),
			);
			const guard = breakers[source];
			return guard === undefined ? build : build.pipe(Effect.provideService(CircuitBreaker.CircuitBreaker, guard));
		});
		const barcodeBreaker = yield* CircuitBreaker.make({ openDuration: "30 seconds", tripPolicy: CircuitBreaker.consecutive(2) }).pipe(
			Effect.provide(CircuitBreaker.layerStoreMemory()),
		);
		const barcodes = yield* makeApiClient({ bodyLimit: 64, cacheFor: "1 minute", schema: Food, source: "barcodes", timeout: "5 seconds" }).pipe(
			Effect.provideService(HttpClient.HttpClient, engine.rawClient()),
			Effect.provideService(CircuitBreaker.CircuitBreaker, barcodeBreaker),
			Effect.provide(recording),
		);
		const oauth = yield* makeApiClient({ bodyLimit: 64, errorSchema: OauthError, schema: Food, source: "oauth", timeout: "5 seconds" }).pipe(
			Effect.provideService(HttpClient.HttpClient, engine.rawClient()),
		);
		const pending: {
			answer?: typeof Food.Type | string;
			excerpt?: string | undefined;
			hold?: FakeHttpHold;
			phase?: "headers" | "body";
			read?: Fiber.Fiber<typeof Food.Type | string>;
		} = {};
		return { ...engine, barcodes, clients, logs, oauth, pending, recording, spans };
	},
	name: "outside read APIs",
	stages: ["routes"],
	verbs: ({ barcodes, clients, lifecycle, oauth, logs, pending, recording, remote, replies, spans }, story) => {
		remote.narrate(story.tell);
		function clientOf(source: Source) {
			return clients[SOURCES.findIndex(([name]) => name === source)];
		}
		// A cached client logs in the context it was built in, an uncached one in its caller's; both record here.
		function settled(call: Effect.Effect<typeof Food.Type | string, ApiClientError>) {
			return call.pipe(
				Effect.provide(recording),
				Effect.catchTag("ApiClientError", (error) =>
					Effect.sync(() => {
						pending.excerpt = error.bodyExcerpt;
						const status = error.status === undefined ? "" : ` ${error.status}`;
						const until = error.retryAfter === undefined ? "" : ` until ${DateTime.formatIso(error.retryAfter)}`;
						const body = error.errorBody === undefined ? "" : ` ${JSON.stringify(error.errorBody)}`;
						return `${error.source}: ${error.reason}${status}${until}${body}`;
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
			return client === undefined
				? Effect.die("No API client was built")
				: settled(client.read(`${remote.url}/body?q=${encodeURIComponent(query)}`).pipe(Effect.map(Option.getOrElse(() => "not found"))));
		}
		return {
			...promotionVerbs({ clientOf, remote, settled }, story),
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
			outsideTraceContexts: () =>
				Effect.sync(() =>
					remote.requests
						.filter(({ path }) => path.startsWith("/orders/"))
						.map(({ headers }) => (headers.traceparent === undefined ? "none" : "traceparent")),
				),
			read,
			readMentions: (...texts: readonly string[]) =>
				Effect.sync(() => {
					const recorded = JSON.stringify([
						spans.map(({ attributes }) => Object.fromEntries(attributes)),
						logs.logs.map(({ annotations, message }) => ({ annotations, message })),
					]);
					return texts.filter((text) => recorded.includes(text));
				}),
			readOrder: (source: Source, order: string, tracing: TracingSwitch = "traced") => {
				story.tell(`${source} reads the order ${order}${tracing === "traced" ? "" : ` with ${tracing}`}`);
				const client = clientOf(source);
				const address = source === "relative-orders" ? `/orders/${order}` : `${remote.url}/orders/${order}`;
				if (client === undefined) {
					return Effect.die("No API client was built");
				}
				const answered = client.read(address).pipe(Effect.map(Option.getOrElse(() => "not found")));
				return settled(switched(answered, tracing));
			},
			readsBarcode: (code: string) => {
				story.tell(`the client looks up barcode ${code}`);
				return barcodes.read(`${remote.url}/body?q=${code}`).pipe(
					Effect.map(Option.match({ onNone: () => "unknown product", onSome: ({ name }) => name })),
					Effect.catchTag("ApiClientError", (error) => Effect.succeed(`${error.source}: ${error.reason}`)),
				);
			},
			readsMany: (count: number, prefix: string) => {
				story.tell(`food searches for ${count} other queries`);
				const client = clientOf("food");
				return client === undefined
					? Effect.die("No API client was built")
					: Effect.forEach(
							Array.from({ length: count }, (_, index) => `${prefix}-${index}`),
							(query) => client.read(`${remote.url}/body?q=${query}`),
							{ discard: true },
						);
			},
			readTimesOut: (source: Source, deadline: Duration.Input = "5 seconds") =>
				Effect.gen(function* () {
					const reading = yield* read(source).pipe(Effect.forkScoped);
					yield* untilTimer(deadline);
					story.tell(`the ${String(deadline)} read deadline passes`);
					return yield* passes(deadline, Fiber.join(reading));
				}),
			recordedLogs: () => Effect.sync(() => logs.logs.map(({ annotations, cause, message }) => ({ annotations, cause, message }))),
			recordedLogText: () => Effect.sync(() => JSON.stringify(logs.logs.map(({ annotations, cause, message }) => ({ annotations, cause, message })))),
			recordedSpans: () => Effect.sync(() => spans.map(({ attributes }) => Object.fromEntries(attributes))),
			refreshesOauthToken: () => {
				story.tell("the oauth client refreshes its access token");
				const request = HttpClientRequest.post(`${remote.url}/oauth2/token`).pipe(
					HttpClientRequest.bodyUrlParams({ "grant_type": "refresh_token", "refresh_token": "private-refresh" }),
				);
				return oauth.write(request).pipe(
					Effect.map(({ name }) => name),
					Effect.catchTag("ApiClientError", (error) =>
						Effect.succeed(
							`${error.source}: status ${error.status ?? "none"} ${error.errorBody === undefined ? "without an error body" : JSON.stringify(error.errorBody)}`,
						),
					),
				);
			},
			refreshesToken: (source: Source = "withings") => {
				story.tell(`${source} refreshes its access token with a form POST`);
				const client = clientOf(source);
				const request = HttpClientRequest.post(`${remote.url}/oauth2/token`).pipe(
					HttpClientRequest.bodyUrlParams({ "grant_type": "refresh_token", "refresh_token": "private-refresh" }),
				);
				return client === undefined ? Effect.die("No API client was built") : settled(client.write(request));
			},
			remoteUrl: () => Effect.succeed(remote.url),
			searchCriteria: () =>
				Effect.sync(() =>
					remote.requests
						.filter(({ path }) => path === "/search")
						.map(({ body, headers }) => `${headers["accept-language"] ?? "none"} ${body.toString()}`),
				),
			searches: () => Effect.sync(() => remote.requests.filter(({ method }) => method === "GET").map(({ query }) => query.get("q"))),
			searchesByCriteria: (source: Source, criteria: unknown, language?: string) => {
				story.tell(`${source} searches by POST with criteria ${JSON.stringify(criteria)}${language === undefined ? "" : ` in ${language}`}`);
				const client = clientOf(source);
				if (client === undefined) {
					return Effect.die("No API client was built");
				}
				return HttpClientRequest.post(`${remote.url}/search`).pipe(
					HttpClientRequest.bodyJson(criteria),
					Effect.map((request) => (language === undefined ? request : HttpClientRequest.setHeader(request, "Accept-Language", language))),
					Effect.orDie,
					Effect.flatMap((request) => settled(client.read(request).pipe(Effect.map(Option.getOrElse(() => "not found"))))),
				);
			},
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

export function outsideJsonText(text: string, status: number) {
	return readApis.trait("routes", `the outside API answers with HTTP ${status} and the JSON text ${text}`, ({ replies }) => {
		replies.body = { chunks: [text], headers: { "content-type": "application/json" }, status };
	});
}

export function withheldRead(phase: "headers" | "body") {
	return readApis.trait("routes", `the remote withholds the response ${phase}`, function* ({ pending, remote }) {
		pending.phase = phase;
		pending.hold = yield* phase === "headers" ? remote.hold("body") : remote.stall("body");
	});
}
