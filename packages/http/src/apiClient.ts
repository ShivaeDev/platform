import { Cache, type Duration, Effect, Exit, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, type HttpClientResponse, UrlParams } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import { absentWhenNotFound } from "#absentWhenNotFound.ts";
import { accepted } from "#accepted.ts";
import { readBoundedBody, readBoundedJson } from "#body.ts";
import { DEFAULT_EXCHANGE_BUDGET } from "#defaults.ts";
import { isOutageStatus, isRemoteStatusError, type RemoteStatusError, ResponseBodyTooLarge } from "#errors.ts";
import { exchangeOutcome } from "#exchangeOutcome.ts";
import { filterStatus } from "#filterStatus.ts";
import { logRequest } from "#logRequest.ts";
import { ReadKey } from "#ReadKey.ts";

export class ApiClientError extends Schema.TaggedError<ApiClientError>()("ApiClientError", {
	bodyExcerpt: Schema.optionalKey(Schema.String),
	errorBody: Schema.optionalKey(Schema.Unknown),
	reason: Schema.Literals(["timeout", "body-too-large", "status", "decode", "transport", "circuit-open"]),
	retryAfter: Schema.optionalKey(Schema.DateTimeUtc),
	source: Schema.String,
	status: Schema.optionalKey(Schema.Number),
}) {
	get isRetryable(): boolean {
		const { reason, status = 0 } = this;
		return ["timeout", "transport", "circuit-open"].includes(reason) || isOutageStatus(status);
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

export interface ApiClientOptions<TError = never> {
	readonly bodyLimit: number;
	readonly cacheFor?: Duration.Input | undefined;
	readonly errorSchema?: Schema.ConstraintDecoder<TError> | undefined;
	readonly source: string;
	readonly timeout?: Duration.Input | undefined;
}

export interface ApiClient<TError = never> {
	readonly read: <A>(
		request: HttpClientRequest.HttpClientRequest | string,
		schema: Schema.ConstraintDecoder<A>,
	) => Effect.Effect<Option.Option<A>, ApiClientFailure<TError>>;
	readonly readBytes: (request: HttpClientRequest.HttpClientRequest | string) => Effect.Effect<Option.Option<Uint8Array>, ApiClientFailure<TError>>;
	readonly send: (request: HttpClientRequest.HttpClientRequest) => Effect.Effect<void, ApiClientFailure<TError>>;
	readonly write: <A>(
		request: HttpClientRequest.HttpClientRequest,
		schema: Schema.ConstraintDecoder<A>,
	) => Effect.Effect<A, ApiClientFailure<TError>>;
}

const CACHE_CAPACITY = 256;

function asRequest(request: HttpClientRequest.HttpClientRequest | string) {
	return typeof request === "string" ? HttpClientRequest.get(request) : request;
}

export const makeApiClient = Effect.fnUntraced(function* <TError = never>(
	options: ApiClientOptions<TError>,
): Effect.fn.Return<ApiClient<TError>, never, HttpClient.HttpClient> {
	const client = filterStatus(yield* HttpClient.HttpClient, { errorSchema: options.errorSchema });
	const breaker = yield* Effect.serviceOption(CircuitBreaker.CircuitBreaker);
	function typed(error: ApiClientError): error is ApiClientFailure<TError> {
		return error.errorBody === undefined || (options.errorSchema !== undefined && Schema.is(options.errorSchema)(error.errorBody));
	}
	function decoded<A>(schema: Schema.ConstraintDecoder<A>) {
		return (response: Effect.Effect<HttpClientResponse.HttpClientResponse, unknown>) =>
			Effect.flatMap(response, (answered) => readBoundedJson(answered, options.bodyLimit, schema));
	}
	function exchange<TAnswer>(
		request: HttpClientRequest.HttpClientRequest,
		answer: (response: Effect.Effect<HttpClientResponse.HttpClientResponse, unknown>) => Effect.Effect<TAnswer, unknown>,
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
	function fetch<A>(request: HttpClientRequest.HttpClientRequest, schema: Schema.ConstraintDecoder<A>) {
		return exchange(request, (response) => absentWhenNotFound(decoded(schema)(response)));
	}
	const { cacheFor } = options;
	const cache =
		cacheFor === undefined
			? undefined
			: yield* Cache.makeWith(({ request, schema }: ReadKey) => fetch(request, schema), {
					capacity: CACHE_CAPACITY,
					timeToLive: (exit) => (Exit.isSuccess(exit) ? cacheFor : 0),
				});
	return {
		read: (request, schema) => {
			const resolved = asRequest(request);
			return cache !== undefined && ["Empty", "Uint8Array"].includes(resolved.body._tag)
				? // The key holds this schema, so the filter only gives the kept answer its type back.
					Effect.map(Cache.get(cache, new ReadKey(resolved, schema)), Option.filter(Schema.is(schema)))
				: fetch(resolved, schema);
		},
		readBytes: (request) =>
			exchange(asRequest(request), (response) =>
				absentWhenNotFound(Effect.flatMap(response, (answered) => readBoundedBody(answered, options.bodyLimit))),
			),
		send: (request) => exchange(request, accepted),
		write: (request, schema) => exchange(request, decoded(schema)),
	};
});
