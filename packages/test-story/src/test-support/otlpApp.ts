import { Clock, Effect, Layer, ManagedRuntime, Tracer } from "effect";
import { FetchHttpClient } from "effect/http";
import { OtlpSerialization, OtlpTracer } from "effect/observability";
import { type OtlpSpan, otlpReceiver } from "#server/otlpReceiver.ts";
import { storyKit } from "#server/storyKit.ts";

const exportWork = Effect.gen(function* () {
	const parent = yield* Effect.currentSpan;
	const child = yield* Effect.gen(function* () {
		const span = yield* Effect.currentSpan;
		span.event("received", 123n, { detail: "event value" });
		span.addLinks([
			{
				attributes: { detail: "link value" },
				span: Tracer.externalSpan({ spanId: "1234567890abcdef", traceId: "1234567890abcdef1234567890abcdef" }),
			},
		]);
		yield* Effect.annotateCurrentSpan({
			count: 42,
			flag: true,
			fractional: 1.5,
			negative: -12,
			nested: { a: "b" },
			planted: "raw-export-secret",
			tags: ["one", "two"],
		});
		return { parentSpanId: parent.spanId, spanId: span.spanId, traceId: span.traceId };
	}).pipe(Effect.withSpan("child", { kind: "client" }));
	return child;
}).pipe(Effect.withSpan("parent"));

interface TracedIds {
	readonly parentSpanId: string;
	readonly spanId: string;
	readonly traceId: string;
}

function exported(receiver: { readonly spans: readonly OtlpSpan[] }, name: string) {
	const span = receiver.spans.find((candidate) => candidate.name === name);
	if (span === undefined) {
		throw new Error(`The receiver has no span named "${name}".`);
	}
	return span;
}

export function otlpApp(protobuf: boolean) {
	return storyKit({
		clock: "test",
		*create() {
			const receiver = yield* otlpReceiver();
			const storyClock = yield* Clock.Clock;
			const runtime = ManagedRuntime.make(
				OtlpTracer.layer({
					exportInterval: "1 hour",
					headers: { "x-collector-token": "collector secret" },
					maxBatchSize: 1,
					resource: { serviceName: "story-exporter" },
					url: `${receiver.url}/v1/traces`,
				}).pipe(
					Layer.provide(protobuf ? OtlpSerialization.layerProtobuf : OtlpSerialization.layerJson),
					Layer.provide(FetchHttpClient.layer),
					Layer.provide(Layer.succeed(Clock.Clock, storyClock)),
				),
			);
			yield* Effect.addFinalizer(() => Effect.promise(() => runtime.dispose()));
			const traced: { ids: TracedIds | undefined } = { ids: undefined };
			return { receiver, runtime, storyClock, traced };
		},
		inspect: ({ receiver }) => receiver.spans.map(({ name }) => name),
		name: protobuf ? "protobuf traces" : "JSON traces",
		stages: ["ready"],
		verbs: ({ receiver, runtime, storyClock, traced }, story) => ({
			exportedSpan: (name: string) => Effect.sync(() => exported(receiver, name)),
			exportedSpanNames: () => Effect.sync(() => receiver.spans.map(({ name }) => name).sort()),
			exportRequests: () =>
				Effect.sync(() =>
					receiver.requests.map(({ headers, path }) => `${path} as ${headers["content-type"]} with token "${headers["x-collector-token"]}"`),
				),
			exportsCarrying: (text: string) => Effect.sync(() => receiver.requests.filter(({ body }) => body.includes(Buffer.from(text))).length),
			shutsDown: () => {
				story.tell("the application shuts down its runtime");
				return Effect.promise(() => runtime.dispose());
			},
			tracedIds: () => Effect.sync(() => traced.ids),
			tracesFailure: () => {
				story.tell("the application traces failed work");
				return Effect.promise(() =>
					runtime.runPromise(
						Effect.fail("failed work").pipe(Effect.withSpan("failed"), Effect.ignore, Effect.provideService(Clock.Clock, storyClock)),
					),
				);
			},
			tracesWork: () => {
				story.tell("the application traces work");
				return Effect.promise(async () => {
					traced.ids = await runtime.runPromise(exportWork.pipe(Effect.provideService(Clock.Clock, storyClock)));
				});
			},
		}),
	});
}
