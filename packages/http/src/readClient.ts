import { Cache, type Duration, Effect, Exit, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, UrlParams } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import { readBoundedJson } from "#body.ts";
import { InvalidBodyLimit, isRemoteStatusError, ResponseBodyTooLarge } from "#errors.ts";
import { filterStatus } from "#filterStatus.ts";

export class ReadClientError extends Schema.TaggedError<ReadClientError>()("ReadClientError", {
	bodyExcerpt: Schema.optionalKey(Schema.String),
	reason: Schema.Literals(["timeout", "body-too-large", "status", "decode", "transport", "invalid-limit", "circuit-open", "circuit-store"]),
	retryAfter: Schema.optionalKey(Schema.DateTimeUtc),
	source: Schema.String,
	status: Schema.optionalKey(Schema.Number),
}) {}

function readFailure(error: unknown, source: string): ReadClientError {
	if (isRemoteStatusError(error)) {
		const { bodyExcerpt, status } = error;
		const retryAfter = error._tag === "RemoteRateLimited" ? error.retryAfter : undefined;
		return new ReadClientError({
			reason: "status",
			source,
			status,
			...(bodyExcerpt === undefined ? {} : { bodyExcerpt }),
			...(retryAfter === undefined ? {} : { retryAfter }),
		});
	}
	let reason: ReadClientError["reason"] = "transport";
	if (error instanceof ResponseBodyTooLarge) {
		reason = "body-too-large";
	} else if (error instanceof InvalidBodyLimit) {
		reason = "invalid-limit";
	} else if (error instanceof Schema.SchemaError) {
		reason = "decode";
	}
	return new ReadClientError({ reason, source });
}

// Mirrors HttpClient.circuitBreakerClassifier for a read that already ended as a ReadClientError, so a timeout of
// the whole read, including its body, counts against the source.
function readOutcome<A>(exit: Exit.Exit<A, ReadClientError>): CircuitBreaker.Outcome {
	if (Exit.isSuccess(exit)) {
		return CircuitBreaker.success;
	}
	const error = Exit.findErrorOption(exit);
	if (Option.isNone(error)) {
		return CircuitBreaker.ignored;
	}
	const { reason, status } = error.value;
	if (reason === "timeout" || reason === "transport" || [408, 500, 502, 503, 504].includes(status ?? 0)) {
		return CircuitBreaker.failure();
	}
	return reason === "status" && status !== 429 ? CircuitBreaker.success : CircuitBreaker.ignored;
}

function rejection(error: CircuitBreaker.CircuitBreakerError, source: string): ReadClientError {
	return new ReadClientError({ reason: error.reason._tag === "CircuitBreakerStoreError" ? "circuit-store" : "circuit-open", source });
}

interface ClientOptions<TSchema extends Schema.Constraint> {
	readonly bodyLimit: number;
	readonly schema: TSchema;
	readonly source: string;
	readonly timeout: Duration.Input;
}

// Without both cache options, every get reaches the outside API.
export type ReadClientOptions<TSchema extends Schema.Constraint> = ClientOptions<TSchema> &
	({ readonly capacity: number; readonly timeToLive: Duration.Input } | { readonly capacity?: undefined; readonly timeToLive?: undefined });

export const makeReadClient = Effect.fnUntraced(function* <TSchema extends Schema.Constraint>(options: ReadClientOptions<TSchema>) {
	const client = filterStatus(yield* HttpClient.HttpClient);
	const breaker = yield* Effect.serviceOption(CircuitBreaker.CircuitBreaker);
	function exchange(request: HttpClientRequest.HttpClientRequest) {
		return Effect.gen(function* () {
			const parsed = URL.parse(request.url);
			yield* Effect.logDebug("Outside API request").pipe(
				Effect.annotateLogs({
					method: request.method,
					source: options.source,
					url: parsed === null ? "<invalid>" : `${parsed.origin}${parsed.pathname}`,
				}),
			);
			const response = yield* client.execute(request);
			return yield* readBoundedJson(response, options.bodyLimit, options.schema);
		}).pipe(
			Effect.mapError((error) => readFailure(error, options.source)),
			Effect.timeoutOrElse({
				duration: options.timeout,
				orElse: () => Effect.fail(new ReadClientError({ reason: "timeout", source: options.source })),
			}),
			Effect.provideService(UrlParams.CurrentRedactedNames, [/.*/u]),
		);
	}
	function guarded(request: HttpClientRequest.HttpClientRequest) {
		if (Option.isNone(breaker)) {
			return exchange(request);
		}
		return exchange(request).pipe(
			breaker.value.execute({ classify: readOutcome, key: options.source }),
			Effect.catchTag("CircuitBreakerError", (error) => Effect.fail(rejection(error, options.source))),
		);
	}
	if (options.capacity === undefined) {
		return { get: (url: string) => guarded(HttpClientRequest.get(url)), send: guarded };
	}
	const { timeToLive } = options;
	const cache = yield* Cache.makeWith((url: string) => guarded(HttpClientRequest.get(url)), {
		capacity: options.capacity,
		timeToLive: (exit) => (Exit.isSuccess(exit) ? timeToLive : 0),
	});
	return { get: (url: string) => Cache.get(cache, url), send: guarded };
});
