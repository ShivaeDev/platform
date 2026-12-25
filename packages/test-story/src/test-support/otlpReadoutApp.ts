import { Context, Effect, Layer, Logger, Redacted } from "effect";
import { FetchHttpClient } from "effect/http";
import { OtlpSerialization, OtlpTracer } from "effect/observability";
import { otlpReceiver } from "#server/otlpReceiver.ts";
import { storyKit } from "#server/storyKit.ts";
import { refusal } from "#test/attempt.ts";

function postExport(url: string, payload: object) {
	return Effect.promise(async () => {
		const response = await fetch(`${url}/v1/traces`, {
			body: JSON.stringify(payload),
			headers: { "content-type": "application/json" },
			method: "POST",
		});
		await response.arrayBuffer();
	});
}

function failedStatus(operation: string, message?: string, service?: string) {
	const span = { name: operation, spanId: "1234567890abcdef", status: { code: 2, message }, traceId: "1234567890abcdef1234567890abcdef" };
	return {
		resourceSpans: [
			{
				resource: { attributes: service === undefined ? [] : [{ key: "service.name", value: { stringValue: service } }] },
				scopeSpans: [{ spans: [span] }],
			},
		],
	};
}

export function otlpReadoutApp(protobuf: boolean) {
	return storyKit({
		clock: "test",
		*create() {
			const receiver = yield* otlpReceiver();
			function tracing(serviceName: string) {
				return Layer.build(
					OtlpTracer.layer({ exportInterval: "1 hour", resource: { serviceName }, url: `${receiver.url}/v1/traces` }).pipe(
						Layer.provide(protobuf ? OtlpSerialization.layerProtobuf : OtlpSerialization.layerJson),
						Layer.provide(FetchHttpClient.layer),
					),
				);
			}
			const contexts = { "document-worker": yield* tracing("document-worker"), "story-readouts": yield* tracing("story-readouts") };
			return { contexts, receiver };
		},
		inspect: ({ receiver }) => ({ errors: receiver.errors(), spans: receiver.spans.map(({ name }) => name) }),
		layer: Logger.layer([]),
		name: `${protobuf ? "protobuf" : "JSON"} telemetry`,
		stages: [],
		verbs: ({ contexts, receiver }, story) => {
			function run<A, E>(action: Effect.Effect<A, E>, service: keyof typeof contexts = "story-readouts") {
				return action.pipe(Effect.provide(contexts[service]));
			}
			return {
				errors: () => Effect.sync(receiver.errors),
				exportsMetadata: (metadata: Record<string, string>) => postExport(receiver.url, { metadata }),
				exportsSecret: (secret: string) => Effect.sync(() => receiver.exportsSecret(secret)),
				flush: () => {
					story.tell("pending telemetry reaches the receiver");
					return Effect.forEach(Object.values(contexts), (context) => receiver.flushHost.pipe(Effect.provideContext(context)), { discard: true });
				},
				flushingHostWithoutExporter: () => {
					story.tell("a story flushes a host built without an OTLP endpoint");
					return refusal(receiver.flushHost.pipe(Effect.provideContext(Context.empty())));
				},
				reports: (message: string, service?: keyof typeof contexts) =>
					run(Effect.fail(new Error(message)).pipe(Effect.withSpan("save document"), Effect.ignore), service),
				reportsStatus: (operation: string, message?: string, service?: string) => postExport(receiver.url, failedStatus(operation, message, service)),
				tracesForm: (body: string) => run(Effect.annotateCurrentSpan("http.request.body", body).pipe(Effect.withSpan("submit form"))),
				tracesSecret: (secret: string, redacted: boolean) =>
					run(Effect.annotateCurrentSpan("secret", redacted ? Redacted.make(secret) : secret).pipe(Effect.withSpan("secret handling"))),
				tracesSecretEvent: (secret: string) =>
					run(Effect.flatMap(Effect.currentSpan, (span) => Effect.sync(() => span.event(secret, 0n))).pipe(Effect.withSpan("secret event"))),
				tracesUrl: (url: string) => run(Effect.annotateCurrentSpan("url.full", url).pipe(Effect.withSpan("send request"))),
			};
		},
	});
}
