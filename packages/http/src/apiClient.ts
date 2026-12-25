import { Cache, type Duration, Effect, Exit, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, type HttpClientResponse, UrlParams } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import { absentWhenNotFound } from "#absentWhenNotFound.ts";
import { accepted } from "#accepted.ts";
import { readBoundedJson } from "#body.ts";
import { DEFAULT_EXCHANGE_BUDGET } from "#defaults.ts";
import { isRemoteStatusError, type RemoteStatusError, ResponseBodyTooLarge } from "#errors.ts";
import { exchangeOutcome } from "#exchangeOutcome.ts";
import { filterStatus } from "#filterStatus.ts";
import { logRequest } from "#logRequest.ts";
import { RequestKey } from "#RequestKey.ts";

export class ApiClientError extends Schema.TaggedError<ApiClientError>()("ApiClientError", {
	bodyExcerpt: Schema.optionalKey(Schema.String),
	errorBody: Schema.optionalKey(Schema.Unknown),
	reason: Schema.Literals(["timeout", "body-too-large", "status", "decode", "transport", "circuit-open"]),
	retryAfter: Schema.optionalKey(Schema.DateTimeUtc),
	source: Schema.String,
	status: Schema.optionalKey(Schema.Number),
}) {
	// The host answers a retryable failure as an outage and any other as an unexpected error, so what the API said stays on the server.
	get isRetryable(): boolean {
		const { reason, status = 0 } = this;
		return ["timeout", "transport", "circuit-open"].includes(reason) || status === 429 || status >= 500;
	}
	override get message(): string {
		const { bodyExcerpt, reason, source, status } = this;
		const failed = `${source} failed with ${status === undefined ? reason : `HTTP ${status}`}`;
		return bodyExcerpt === undefined ? failed : `${failed}: ${bodyExcerpt}`;
	}
}

export type ApiClientFailure<TError> = ApiClientError & { readonly errorBody?: TError };

function statusFailure(error: RemoteStatusError, source: string) {
	const { bodyExcerpt, errorBody, status } = error;
	const retryAfter = error._tag === "RemoteRateLimited" ? error.retryAfter : undefined;
	return new ApiClientError({
		reason: "status",
		source,
		status,
		...(bodyExcerpt === undefined ? {} : { bodyExcerpt }),
		...(errorBody === undefined ? {} : { errorBody }),
		...(retryAfter === undefined ? {} : { retryAfter }),
	});
}

function exchangeFailure(error: unknown, source: string): ApiClientError {
	if (isRemoteStatusError(error)) {
		return statusFailure(error, source);
	}
	let reason: ApiClientError["reason"] = "transport";
	if (error instanceof ResponseBodyTooLarge) {
		reason = "body-too-large";
	} else if (error instanceof Schema.SchemaError) {
		reason = "decode";
	}
	return new ApiClientError({ reason, source });
}

export interface ApiClientOptions<TSchema extends Schema.Constraint, TError = never> {
	readonly bodyLimit: number;
	readonly cacheFor?: Duration.Input | undefined;
	readonly errorSchema?: Schema.ConstraintDecoder<TError> | undefined;
	readonly schema: TSchema;
	readonly source: string;
	readonly timeout?: Duration.Input | undefined;
}

// R holds the services the payload schema needs to decode: none for a plain Struct.
export interface ApiClient<A, R = never, TError = never> {
	readonly read: (request: HttpClientRequest.HttpClientRequest | string) => Effect.Effect<Option.Option<A>, ApiClientFailure<TError>, R>;
	readonly send: (request: HttpClientRequest.HttpClientRequest) => Effect.Effect<void, ApiClientFailure<TError>>;
	readonly write: (request: HttpClientRequest.HttpClientRequest) => Effect.Effect<A, ApiClientFailure<TError>, R>;
}

const CACHE_CAPACITY = 256;

export const makeApiClient = Effect.fnUntraced(function* <TSchema extends Schema.Constraint, TError = never>(
	options: ApiClientOptions<TSchema, TError>,
): Effect.fn.Return<ApiClient<TSchema["Type"], TSchema["DecodingServices"], TError>, never, HttpClient.HttpClient | TSchema["DecodingServices"]> {
	const client = filterStatus(yield* HttpClient.HttpClient, { errorSchema: options.errorSchema });
	const breaker = yield* Effect.serviceOption(CircuitBreaker.CircuitBreaker);
	function typed(error: ApiClientError): error is ApiClientFailure<TError> {
		return error.errorBody === undefined || (options.errorSchema !== undefined && Schema.is(options.errorSchema)(error.errorBody));
	}
	function decoded(response: Effect.Effect<HttpClientResponse.HttpClientResponse, unknown>) {
		return Effect.flatMap(response, (answered) => readBoundedJson(answered, options.bodyLimit, options.schema));
	}
	function exchange<TAnswer, R>(
		request: HttpClientRequest.HttpClientRequest,
		answer: (response: Effect.Effect<HttpClientResponse.HttpClientResponse, unknown>) => Effect.Effect<TAnswer, unknown, R>,
	) {
		const exchanged = Effect.gen(function* () {
			yield* logRequest(request, options.source);
			return yield* client.execute(request);
		}).pipe(
			answer,
			Effect.mapError((error) => exchangeFailure(error, options.source)),
			Effect.timeoutOrElse({
				duration: options.timeout ?? DEFAULT_EXCHANGE_BUDGET,
				orElse: () => Effect.fail(new ApiClientError({ reason: "timeout", source: options.source })),
			}),
			Effect.provideService(UrlParams.CurrentRedactedNames, [/.*/u]),
		);
		const guarded = Option.isNone(breaker)
			? exchanged
			: exchanged.pipe(
					breaker.value.execute({ classify: exchangeOutcome, key: options.source }),
					Effect.catchTag("CircuitBreakerError", () => Effect.fail(new ApiClientError({ reason: "circuit-open", source: options.source }))),
				);
		return guarded.pipe(Effect.catch((error) => (typed(error) ? Effect.fail(error) : Effect.die(error))));
	}
	function fetch(request: HttpClientRequest.HttpClientRequest) {
		return exchange(request, (response) => absentWhenNotFound(decoded(response)));
	}
	function write(request: HttpClientRequest.HttpClientRequest) {
		return exchange(request, decoded);
	}
	function send(request: HttpClientRequest.HttpClientRequest) {
		return exchange(request, accepted);
	}
	const { cacheFor } = options;
	if (cacheFor === undefined) {
		return { read: (request) => fetch(typeof request === "string" ? HttpClientRequest.get(request) : request), send, write };
	}
	const cache = yield* Cache.makeWith((key: RequestKey) => fetch(key.request), {
		capacity: CACHE_CAPACITY,
		timeToLive: (exit) => (Exit.isSuccess(exit) ? cacheFor : 0),
	});
	function read(request: HttpClientRequest.HttpClientRequest | string) {
		const resolved = typeof request === "string" ? HttpClientRequest.get(request) : request;
		return ["Empty", "Uint8Array"].includes(resolved.body._tag) ? Cache.get(cache, new RequestKey(resolved)) : fetch(resolved);
	}
	return { read, send, write };
});
