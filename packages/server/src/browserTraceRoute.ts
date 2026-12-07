import { ByteSize, Effect, Layer, Option, Schema } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServerRequest, HttpServerRespondable, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { OtlpProxy } from "effect/observability";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { browserAdmission, browserRateLimiter } from "#browserAdmission.ts";
import { otlpHeaders, otlpRequestTimeout, otlpTracesEndpoint } from "#otlpExportConfig.ts";
import { otlpHttpClient } from "#otlpHttpClient.ts";
import { OtlpTraceRequest, redactTraceRequest } from "#otlpTraceRequest.ts";
import { RedactionPolicy } from "#RedactionPolicy.ts";

const MAX_BODY = ByteSize.kibibytes(512);
const TraceRequestJson = Schema.fromJsonString(OtlpTraceRequest);

function isJson(contentType: string | undefined) {
	return contentType?.split(";")[0]?.trim().toLowerCase() === "application/json";
}

// Protobuf would reach the collector unread, so only a JSON export is decoded, redacted and re-encoded.
const redactedExport = Effect.gen(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	if (!isJson(request.headers["content-type"])) {
		return HttpServerResponse.empty({ status: HttpStatus.fromLiteral("UnsupportedMediaType") });
	}
	const body = yield* request.text.pipe(
		Effect.provideService(HttpIncomingMessage.MaxBodySize, MAX_BODY),
		Effect.catch(HttpServerRespondable.toResponse),
	);
	if (HttpServerResponse.isHttpServerResponse(body)) {
		return body;
	}
	const decoded = yield* Schema.decodeUnknownEffect(TraceRequestJson)(body).pipe(Effect.option);
	if (Option.isNone(decoded)) {
		return HttpServerResponse.empty({ status: HttpStatus.fromLiteral("BadRequest") });
	}
	return yield* Schema.encodeEffect(TraceRequestJson)(redactTraceRequest(decoded.value, yield* RedactionPolicy)).pipe(Effect.orDie);
});

export function browserTraceRoute(trustedProxy?: string) {
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			const admission = yield* browserAdmission("traces", trustedProxy, 60);
			const endpoint = yield* otlpTracesEndpoint;
			if (endpoint === undefined) {
				yield* router.add(
					"POST",
					BROWSER_TRACES_PATH,
					Effect.map(
						admission,
						Option.getOrElse(() => HttpServerResponse.empty({ status: HttpStatus.fromLiteral("NoContent") })),
					),
				);
				return;
			}
			const timeout = yield* otlpRequestTimeout;
			const url = endpoint.toString();
			const proxy = yield* OtlpProxy.make({ baseUrl: url, headers: yield* otlpHeaders, timeout, urls: { traces: url } }).pipe(
				Effect.provide(otlpHttpClient(timeout)),
			);
			yield* router.add(
				"POST",
				BROWSER_TRACES_PATH,
				Effect.gen(function* () {
					const refusal = yield* admission;
					if (Option.isSome(refusal)) {
						return refusal.value;
					}
					const redacted = yield* redactedExport;
					if (HttpServerResponse.isHttpServerResponse(redacted)) {
						return redacted;
					}
					// OtlpProxy reads the export from the request, so it receives a request that carries only the redacted body.
					const forwarded = HttpServerRequest.fromWeb(
						new Request(new URL(BROWSER_TRACES_PATH, "http://localhost"), {
							body: redacted,
							headers: { "content-type": "application/json" },
							method: "POST",
						}),
					);
					return yield* Effect.provideService(proxy.traces, HttpServerRequest.HttpServerRequest, forwarded);
				}),
			);
		}).pipe(Effect.orDie),
	).pipe(Layer.provide(browserRateLimiter));
}
