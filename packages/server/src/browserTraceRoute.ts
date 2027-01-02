import { ByteSize, Effect, Layer, Schema } from "effect";
import { HttpClientRequest, HttpIncomingMessage, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { OtlpProxy, OtlpSerialization } from "effect/observability";
import { BROWSER_TRACES_PATH } from "@shivaedev/contract/browserTraces.ts";
import { BadRequest, UnsupportedMediaType } from "@shivaedev/errors/taxonomy.ts";
import { readBoundedBody } from "@shivaedev/http/server/boundedBody.ts";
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

// Protobuf from the browser would reach the collector unread, so the route accepts only JSON, masks it, and forwards it as protobuf so collectors
// that decode OTLP/JSON ids as base64 keep the trace and span ids intact.
const redactedExport = Effect.gen(function* () {
	const { headers } = yield* HttpServerRequest.HttpServerRequest;
	if (!isJson(headers["content-type"])) {
		return yield* new UnsupportedMediaType({ message: "Browser traces are accepted only as OTLP JSON" });
	}
	const body = yield* Effect.provideService(readBoundedBody(), HttpIncomingMessage.MaxBodySize, MAX_BODY);
	const decoded = yield* Schema.decodeUnknownEffect(TraceRequestJson)(new TextDecoder().decode(body)).pipe(
		Effect.mapError(() => new BadRequest({ message: "The body is not an OTLP JSON trace export" })),
	);
	return redactTraceRequest(decoded, yield* RedactionPolicy);
});

const forwardedExport = Effect.fnUntraced(function* (endpoint: URL) {
	const timeout = yield* otlpRequestTimeout;
	const url = endpoint.toString();
	const serialization = yield* OtlpSerialization.OtlpSerialization;
	const { traces } = yield* OtlpProxy.make({ baseUrl: url, headers: yield* otlpHeaders, timeout, urls: { traces: url } }).pipe(
		Effect.provide(otlpHttpClient(timeout)),
	);
	// OtlpProxy reads the export from the request, so it receives a request that carries only the masked protobuf body.
	return Effect.flatMap(redactedExport, (redacted) =>
		Effect.provideService(
			traces,
			HttpServerRequest.HttpServerRequest,
			HttpServerRequest.fromClientRequest(HttpClientRequest.post(url).pipe(HttpClientRequest.setBody(serialization.traces(redacted)))),
		),
	);
});

export const browserTraceRoute = HttpRouter.use((router) =>
	Effect.gen(function* () {
		const admitted = yield* browserAdmission("traces", 60);
		const endpoint = yield* otlpTracesEndpoint;
		const received =
			endpoint === undefined
				? Effect.succeed(HttpServerResponse.empty({ status: HttpStatus.fromLiteral("NoContent") }))
				: yield* forwardedExport(endpoint);
		yield* router.add("POST", BROWSER_TRACES_PATH, admitted(received));
	}).pipe(Effect.orDie),
).pipe(Layer.provide([browserRateLimiter, OtlpSerialization.layerProtobuf]));
