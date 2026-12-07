import { Cache, type Duration, Effect, Exit, Option, Schema } from "effect";
import { HttpClient, UrlParams } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import { readBoundedJson } from "#body.ts";
import { InvalidBodyLimit, isRemoteStatusError, ResponseBodyTooLarge } from "#errors.ts";
import { filterStatus } from "#filterStatus.ts";

export class ReadClientError extends Schema.TaggedError<ReadClientError>()("ReadClientError", {
	bodyExcerpt: Schema.optionalKey(Schema.String),
	reason: Schema.Literals(["timeout", "body-too-large", "status", "decode", "transport", "invalid-limit", "circuit-open", "circuit-store"]),
	source: Schema.String,
	status: Schema.optionalKey(Schema.Number),
}) {}

function readFailure(error: unknown, source: string): ReadClientError {
	if (isRemoteStatusError(error)) {
		const { bodyExcerpt, status } = error;
		return new ReadClientError({ reason: "status", source, status, ...(bodyExcerpt === undefined ? {} : { bodyExcerpt }) });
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

export interface ReadClientOptions<TSchema extends Schema.Constraint> {
	readonly bodyLimit: number;
	readonly capacity: number;
	readonly schema: TSchema;
	readonly source: string;
	readonly timeout: Duration.Input;
	readonly timeToLive: Duration.Input;
}

export const makeReadClient = Effect.fnUntraced(function* <TSchema extends Schema.Constraint>(options: ReadClientOptions<TSchema>) {
	const client = filterStatus(yield* HttpClient.HttpClient);
	const breaker = yield* Effect.serviceOption(CircuitBreaker.CircuitBreaker);
	function lookup(url: string) {
		return Effect.gen(function* () {
			const parsed = URL.parse(url);
			yield* Effect.logDebug("Outside API request").pipe(
				Effect.annotateLogs({ method: "GET", source: options.source, url: parsed === null ? "<invalid>" : `${parsed.origin}${parsed.pathname}` }),
			);
			const response = yield* client.get(url);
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
	function guarded(url: string) {
		if (Option.isNone(breaker)) {
			return lookup(url);
		}
		return lookup(url).pipe(
			breaker.value.execute({ classify: readOutcome, key: options.source }),
			Effect.catchTag("CircuitBreakerError", (error) => Effect.fail(rejection(error, options.source))),
		);
	}
	const cache = yield* Cache.makeWith(guarded, {
		capacity: options.capacity,
		timeToLive: (exit) => (Exit.isSuccess(exit) ? options.timeToLive : 0),
	});
	return { get: (url: string) => Cache.get(cache, url) };
});
