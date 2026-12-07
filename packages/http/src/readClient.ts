import { Cache, type Duration, Effect, Exit, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, UrlParams } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import { absentWhenNotFound } from "#absentWhenNotFound.ts";
import { readBoundedJson } from "#body.ts";
import { errorBody } from "#errorBody.ts";
import { InvalidBodyLimit, isRemoteStatusError, ResponseBodyTooLarge } from "#errors.ts";
import { filterStatus } from "#filterStatus.ts";
import { RequestKey } from "#RequestKey.ts";
import { readOutcome } from "#readOutcome.ts";

export class ReadClientError extends Schema.TaggedError<ReadClientError>()("ReadClientError", {
	bodyExcerpt: Schema.optionalKey(Schema.String),
	errorBody: Schema.optionalKey(Schema.Unknown),
	reason: Schema.Literals(["timeout", "body-too-large", "status", "decode", "transport", "invalid-limit", "circuit-open", "circuit-store"]),
	retryAfter: Schema.optionalKey(Schema.DateTimeUtc),
	source: Schema.String,
	status: Schema.optionalKey(Schema.Number),
}) {}

export type ReadClientFailure<TError> = ReadClientError & { readonly errorBody?: TError };

function readFailure(error: unknown, source: string, decodeError: (excerpt: string) => Option.Option<unknown>): ReadClientError {
	if (isRemoteStatusError(error)) {
		const { bodyExcerpt, status } = error;
		const retryAfter = error._tag === "RemoteRateLimited" ? error.retryAfter : undefined;
		const decoded = bodyExcerpt === undefined ? Option.none() : decodeError(bodyExcerpt);
		return new ReadClientError({
			reason: "status",
			source,
			status,
			...(bodyExcerpt === undefined ? {} : { bodyExcerpt }),
			...(Option.isNone(decoded) ? {} : { errorBody: decoded.value }),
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

function rejection(error: CircuitBreaker.CircuitBreakerError, source: string): ReadClientError {
	return new ReadClientError({ reason: error.reason._tag === "CircuitBreakerStoreError" ? "circuit-store" : "circuit-open", source });
}

interface ClientOptions<TSchema extends Schema.Constraint, TError> {
	readonly bodyLimit: number;
	readonly errorSchema?: Schema.ConstraintDecoder<TError> | undefined;
	readonly schema: TSchema;
	readonly source: string;
	readonly timeout: Duration.Input;
}

// Without both cache options, every call reaches the outside API.
type CacheOptions =
	| { readonly capacity: number; readonly timeToLive: Duration.Input }
	| { readonly capacity?: undefined; readonly timeToLive?: undefined };

export type ReadClientOptions<TSchema extends Schema.Constraint, TError = never> = ClientOptions<TSchema, TError> &
	CacheOptions & { readonly notFound?: "none" | undefined };

// R holds the services the payload schema needs to decode: none for a plain Struct.
export interface ReadClient<A, R = never, TError = never> {
	readonly get: (url: string) => Effect.Effect<A, ReadClientFailure<TError>, R>;
	readonly query: (request: HttpClientRequest.HttpClientRequest) => Effect.Effect<A, ReadClientFailure<TError>, R>;
	readonly send: (request: HttpClientRequest.HttpClientRequest) => Effect.Effect<A, ReadClientFailure<TError>, R>;
}

const build = Effect.fnUntraced(function* <TSchema extends Schema.Constraint, TAnswer, TError>(
	options: ClientOptions<TSchema, TError> & CacheOptions,
	answer: <E, R>(read: Effect.Effect<TSchema["Type"], E, R>) => Effect.Effect<TAnswer, E, R>,
) {
	const client = filterStatus(yield* HttpClient.HttpClient);
	const breaker = yield* Effect.serviceOption(CircuitBreaker.CircuitBreaker);
	const errorBodies = errorBody(options.errorSchema);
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
			answer,
			Effect.mapError((error) => readFailure(error, options.source, errorBodies.decode)),
			Effect.timeoutOrElse({
				duration: options.timeout,
				orElse: () => Effect.fail(new ReadClientError({ reason: "timeout", source: options.source })),
			}),
			Effect.provideService(UrlParams.CurrentRedactedNames, [/.*/u]),
		);
	}
	function send(request: HttpClientRequest.HttpClientRequest) {
		const read = Option.isNone(breaker)
			? exchange(request)
			: exchange(request).pipe(
					breaker.value.execute({ classify: readOutcome, key: options.source }),
					Effect.catchTag("CircuitBreakerError", (error) => Effect.fail(rejection(error, options.source))),
				);
		return read.pipe(Effect.catch((error) => (errorBodies.typed(error) ? Effect.fail(error) : Effect.die(error))));
	}
	if (options.capacity === undefined) {
		return { get: (url: string) => send(HttpClientRequest.get(url)), query: send, send } satisfies ReadClient<
			TAnswer,
			TSchema["DecodingServices"],
			TError
		>;
	}
	const { timeToLive } = options;
	const cache = yield* Cache.makeWith((key: RequestKey) => send(key.request), {
		capacity: options.capacity,
		timeToLive: (exit) => (Exit.isSuccess(exit) ? timeToLive : 0),
	});
	function query(request: HttpClientRequest.HttpClientRequest) {
		return ["Empty", "Uint8Array"].includes(request.body._tag) ? Cache.get(cache, new RequestKey(request)) : send(request);
	}
	return { get: (url: string) => query(HttpClientRequest.get(url)), query, send } satisfies ReadClient<TAnswer, TSchema["DecodingServices"], TError>;
});

type Built<A, TSchema extends Schema.Constraint, TError> = Effect.Effect<
	ReadClient<A, TSchema["DecodingServices"], TError>,
	never,
	HttpClient.HttpClient | TSchema["DecodingServices"]
>;

export function makeReadClient<TSchema extends Schema.Constraint, TError = never>(
	options: ReadClientOptions<TSchema, TError> & { readonly notFound: "none" },
): Built<Option.Option<TSchema["Type"]>, TSchema, TError>;
export function makeReadClient<TSchema extends Schema.Constraint, TError = never>(
	options: ReadClientOptions<TSchema, TError> & { readonly notFound?: undefined },
): Built<TSchema["Type"], TSchema, TError>;
export function makeReadClient<TSchema extends Schema.Constraint, TError = never>(
	options: ReadClientOptions<TSchema, TError>,
): Built<TSchema["Type"], TSchema, TError> | Built<Option.Option<TSchema["Type"]>, TSchema, TError> {
	return options.notFound === "none"
		? build<TSchema, Option.Option<TSchema["Type"]>, TError>(options, absentWhenNotFound)
		: build(options, (read) => read);
}
