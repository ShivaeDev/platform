import { Cache, type Duration, Effect, Exit, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpTraceContext, UrlParams } from "effect/http";
import { CircuitBreaker } from "effect/persistence";
import { absentWhenNotFound } from "#absentWhenNotFound.ts";
import { readBoundedJson } from "#body.ts";
import { checkStatus } from "#checkStatus.ts";
import { errorBody } from "#errorBody.ts";
import { InvalidBodyLimit, isRemoteStatusError, ResponseBodyTooLarge } from "#errors.ts";
import { exchangeOutcome } from "#exchangeOutcome.ts";
import { filterStatus } from "#filterStatus.ts";
import { RequestKey } from "#RequestKey.ts";
import { DEFAULT_EXCHANGE_BUDGET, withinExchangeBudget } from "#withinExchangeBudget.ts";

export class ApiClientError extends Schema.TaggedError<ApiClientError>()("ApiClientError", {
	bodyExcerpt: Schema.optionalKey(Schema.String),
	errorBody: Schema.optionalKey(Schema.Unknown),
	reason: Schema.Literals(["timeout", "body-too-large", "status", "decode", "transport", "invalid-limit", "circuit-open", "circuit-store"]),
	retryAfter: Schema.optionalKey(Schema.DateTimeUtc),
	source: Schema.String,
	status: Schema.optionalKey(Schema.Number),
}) {}

export type ApiClientFailure<TError> = ApiClientError & { readonly errorBody?: TError };

function exchangeFailure(error: unknown, source: string, decodeError: (excerpt: string) => Option.Option<unknown>): ApiClientError {
	if (isRemoteStatusError(error)) {
		const { bodyExcerpt, status } = error;
		const retryAfter = error._tag === "RemoteRateLimited" ? error.retryAfter : undefined;
		const decoded = bodyExcerpt === undefined ? Option.none() : decodeError(bodyExcerpt);
		return new ApiClientError({
			reason: "status",
			source,
			status,
			...(bodyExcerpt === undefined ? {} : { bodyExcerpt }),
			...(Option.isNone(decoded) ? {} : { errorBody: decoded.value }),
			...(retryAfter === undefined ? {} : { retryAfter }),
		});
	}
	let reason: ApiClientError["reason"] = "transport";
	if (error instanceof ResponseBodyTooLarge) {
		reason = "body-too-large";
	} else if (error instanceof InvalidBodyLimit) {
		reason = "invalid-limit";
	} else if (error instanceof Schema.SchemaError) {
		reason = "decode";
	}
	return new ApiClientError({ reason, source });
}

function rejection(error: CircuitBreaker.CircuitBreakerError, source: string): ApiClientError {
	return new ApiClientError({ reason: error.reason._tag === "CircuitBreakerStoreError" ? "circuit-store" : "circuit-open", source });
}

export interface ApiClientOptions<TSchema extends Schema.Constraint, TError = never> {
	readonly bodyLimit: number;
	readonly cacheFor?: Duration.Input | undefined;
	readonly errorSchema?: Schema.ConstraintDecoder<TError> | undefined;
	readonly privatePath?: boolean | undefined;
	readonly schema: TSchema;
	readonly source: string;
	readonly timeout?: Duration.Input | undefined;
}

// R holds the services the payload schema needs to decode: none for a plain Struct.
export interface ApiClient<A, R = never, TError = never> {
	readonly read: (request: HttpClientRequest.HttpClientRequest | string) => Effect.Effect<Option.Option<A>, ApiClientFailure<TError>, R>;
	readonly write: (request: HttpClientRequest.HttpClientRequest) => Effect.Effect<A, ApiClientFailure<TError>, R>;
}

const CACHE_CAPACITY = 256;
const PRIVATE_PATH = "/REDACTED";

// Effect's own client span records the path it sends, so a private path gets this span instead, which names the host and the method.
const privateExchange = Effect.fnUntraced(function* (request: HttpClientRequest.HttpClientRequest, url: URL, source: string) {
	const shown = `${url.origin}${PRIVATE_PATH}`;
	const attributes = { "http.request.method": request.method, "server.address": url.hostname, "url.full": shown, "url.path": PRIVATE_PATH };
	const client = yield* HttpClient.HttpClient;
	return yield* Effect.gen(function* () {
		const span = yield* Effect.orDie(Effect.currentSpan);
		const response = yield* client.execute(HttpClientRequest.setHeaders(request, HttpTraceContext.toHeaders(span)));
		span.attribute("http.response.status_code", response.status);
		return yield* checkStatus(response, { url: shown });
	}).pipe(
		Effect.mapError((error) => (isRemoteStatusError(error) ? error : new ApiClientError({ reason: "transport", source }))),
		Effect.provideService(HttpClient.TracerDisabledWhen, () => true),
		Effect.withSpan(`http.client ${request.method}`, { attributes, kind: "client" }),
	);
});

export const makeApiClient = Effect.fnUntraced(function* <TSchema extends Schema.Constraint, TError = never>(
	options: ApiClientOptions<TSchema, TError>,
): Effect.fn.Return<ApiClient<TSchema["Type"], TSchema["DecodingServices"], TError>, never, HttpClient.HttpClient | TSchema["DecodingServices"]> {
	const native = yield* HttpClient.HttpClient;
	const client = filterStatus(native);
	const breaker = yield* Effect.serviceOption(CircuitBreaker.CircuitBreaker);
	const errorBodies = errorBody(options.errorSchema);
	function timedOut() {
		return new ApiClientError({ reason: "timeout", source: options.source });
	}
	function exchange<TAnswer>(
		request: HttpClientRequest.HttpClientRequest,
		answer: <E, R>(response: Effect.Effect<TSchema["Type"], E, R>) => Effect.Effect<TAnswer, E, R>,
	) {
		const parsed = URL.parse(request.url);
		const exchanged = Effect.gen(function* () {
			yield* Effect.logDebug("Outside API request").pipe(
				Effect.annotateLogs({
					method: request.method,
					source: options.source,
					url: parsed === null ? "<invalid>" : `${parsed.origin}${options.privatePath ? PRIVATE_PATH : parsed.pathname}`,
				}),
			);
			const response = yield* options.privatePath && parsed !== null
				? privateExchange(request, parsed, options.source).pipe(Effect.provideService(HttpClient.HttpClient, native))
				: client.execute(request);
			return yield* readBoundedJson(response, options.bodyLimit, options.schema);
		}).pipe(
			answer,
			Effect.mapError((error) => exchangeFailure(error, options.source, errorBodies.decode)),
			withinExchangeBudget(options.timeout ?? DEFAULT_EXCHANGE_BUDGET, timedOut),
			Effect.provideService(UrlParams.CurrentRedactedNames, [/.*/u]),
		);
		const guarded = Option.isNone(breaker)
			? exchanged
			: exchanged.pipe(
					breaker.value.execute({ classify: exchangeOutcome, key: options.source }),
					Effect.catchTag("CircuitBreakerError", (error) => Effect.fail(rejection(error, options.source))),
				);
		return guarded.pipe(Effect.catch((error) => (errorBodies.typed(error) ? Effect.fail(error) : Effect.die(error))));
	}
	function fetch(request: HttpClientRequest.HttpClientRequest) {
		return exchange(request, absentWhenNotFound);
	}
	function write(request: HttpClientRequest.HttpClientRequest) {
		return exchange(request, (response) => response);
	}
	const { cacheFor } = options;
	if (cacheFor === undefined) {
		return { read: (request) => fetch(typeof request === "string" ? HttpClientRequest.get(request) : request), write };
	}
	const cache = yield* Cache.makeWith((key: RequestKey) => fetch(key.request), {
		capacity: CACHE_CAPACITY,
		timeToLive: (exit) => (Exit.isSuccess(exit) ? cacheFor : 0),
	});
	function read(request: HttpClientRequest.HttpClientRequest | string) {
		const resolved = typeof request === "string" ? HttpClientRequest.get(request) : request;
		return ["Empty", "Uint8Array"].includes(resolved.body._tag) ? Cache.get(cache, new RequestKey(resolved)) : fetch(resolved);
	}
	return { read, write };
});
