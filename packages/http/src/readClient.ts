import { Cache, type Duration, Effect, Exit, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, UrlParams } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import { readBoundedJson } from "#body.ts";
import { InvalidBodyLimit, isRemoteStatusError, ResponseBodyTooLarge } from "#errors.ts";
import { filterStatus } from "#filterStatus.ts";
import { RequestKey } from "#RequestKey.ts";
import { readOutcome } from "#readOutcome.ts";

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

function rejection(error: CircuitBreaker.CircuitBreakerError, source: string): ReadClientError {
	return new ReadClientError({ reason: error.reason._tag === "CircuitBreakerStoreError" ? "circuit-store" : "circuit-open", source });
}

interface ClientOptions<TSchema extends Schema.Constraint> {
	readonly bodyLimit: number;
	readonly schema: TSchema;
	readonly source: string;
	readonly timeout: Duration.Input;
}

// Without both cache options, every call reaches the outside API.
type CacheOptions =
	| { readonly capacity: number; readonly timeToLive: Duration.Input }
	| { readonly capacity?: undefined; readonly timeToLive?: undefined };

export type ReadClientOptions<TSchema extends Schema.Constraint> = ClientOptions<TSchema> & CacheOptions & { readonly notFound?: "none" | undefined };

// R holds the services the payload schema needs to decode: none for a plain Struct.
export interface ReadClient<A, R = never> {
	readonly get: (url: string) => Effect.Effect<A, ReadClientError, R>;
	readonly query: (request: HttpClientRequest.HttpClientRequest) => Effect.Effect<A, ReadClientError, R>;
	readonly send: (request: HttpClientRequest.HttpClientRequest) => Effect.Effect<A, ReadClientError, R>;
}

const build = Effect.fnUntraced(function* <TSchema extends Schema.Constraint, TAnswer>(
	options: ClientOptions<TSchema> & CacheOptions,
	answer: <E, R>(read: Effect.Effect<TSchema["Type"], E, R>) => Effect.Effect<TAnswer, E, R>,
) {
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
			answer,
			Effect.mapError((error) => readFailure(error, options.source)),
			Effect.timeoutOrElse({
				duration: options.timeout,
				orElse: () => Effect.fail(new ReadClientError({ reason: "timeout", source: options.source })),
			}),
			Effect.provideService(UrlParams.CurrentRedactedNames, [/.*/u]),
		);
	}
	function send(request: HttpClientRequest.HttpClientRequest) {
		if (Option.isNone(breaker)) {
			return exchange(request);
		}
		return exchange(request).pipe(
			breaker.value.execute({ classify: readOutcome, key: options.source }),
			Effect.catchTag("CircuitBreakerError", (error) => Effect.fail(rejection(error, options.source))),
		);
	}
	if (options.capacity === undefined) {
		return { get: (url: string) => send(HttpClientRequest.get(url)), query: send, send } satisfies ReadClient<TAnswer, TSchema["DecodingServices"]>;
	}
	const { timeToLive } = options;
	const cache = yield* Cache.makeWith((key: RequestKey) => send(key.request), {
		capacity: options.capacity,
		timeToLive: (exit) => (Exit.isSuccess(exit) ? timeToLive : 0),
	});
	function query(request: HttpClientRequest.HttpClientRequest) {
		return ["Empty", "Uint8Array"].includes(request.body._tag) ? Cache.get(cache, new RequestKey(request)) : send(request);
	}
	return { get: (url: string) => query(HttpClientRequest.get(url)), query, send } satisfies ReadClient<TAnswer, TSchema["DecodingServices"]>;
});

function absentWhenNotFound<A, E, R>(read: Effect.Effect<A, E, R>): Effect.Effect<Option.Option<A>, E, R> {
	return read.pipe(
		Effect.map(Option.some),
		Effect.catchIf(
			(error) => isRemoteStatusError(error) && error._tag === "RemoteNotFound",
			() => Effect.succeed(Option.none()),
		),
	);
}

type Built<A, TSchema extends Schema.Constraint> = Effect.Effect<
	ReadClient<A, TSchema["DecodingServices"]>,
	never,
	HttpClient.HttpClient | TSchema["DecodingServices"]
>;

export function makeReadClient<TSchema extends Schema.Constraint>(
	options: ReadClientOptions<TSchema> & { readonly notFound: "none" },
): Built<Option.Option<TSchema["Type"]>, TSchema>;
export function makeReadClient<TSchema extends Schema.Constraint>(
	options: ReadClientOptions<TSchema> & { readonly notFound?: undefined },
): Built<TSchema["Type"], TSchema>;
export function makeReadClient<TSchema extends Schema.Constraint>(
	options: ReadClientOptions<TSchema>,
): Built<TSchema["Type"], TSchema> | Built<Option.Option<TSchema["Type"]>, TSchema> {
	return options.notFound === "none" ? build<TSchema, Option.Option<TSchema["Type"]>>(options, absentWhenNotFound) : build(options, (read) => read);
}
