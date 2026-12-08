import { Deferred, Effect, Layer, Option, Tracer } from "effect";
import { spanEnded } from "#server/adapters/spanEnded.ts";

function path(span: Tracer.AnySpan): string {
	if (span._tag === "ExternalSpan") {
		return `external ${span.spanId}`;
	}
	return Option.match(span.parent, { onNone: () => span.name, onSome: (parent) => `${path(parent)} > ${span.name}` });
}

export function describeSpan(span: Tracer.NativeSpan): string {
	const status = span.status._tag === "Ended" ? "ended" : "still open";
	if (Option.isNone(span.parent)) {
		return `a root span, ${status}`;
	}
	const parent = span.parent.value;
	if (parent._tag === "ExternalSpan") {
		return `under external span ${parent.spanId} in trace ${parent.traceId}, ${status}`;
	}
	return `under "${parent.name}", ${status}`;
}

// Recording stops when the acquiring scope closes, so a fiber that outlives its story cannot add spans to that story's readouts.
export const spanRecorder = Effect.gen(function* () {
	const spans: Tracer.NativeSpan[] = [];
	const endings = new Map<Tracer.NativeSpan, Deferred.Deferred<void>>();
	let recording = true;
	const tracer = Tracer.make({
		span: (options) => {
			const span = new Tracer.NativeSpan(options);
			if (recording) {
				spans.push(span);
				endings.set(span, spanEnded(span));
			}
			return span;
		},
	});
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			recording = false;
		}),
	);
	return {
		attributeValues: () => Effect.sync(() => spans.flatMap((span) => [...span.attributes.values()].map(String))),
		layer: Layer.succeed(Tracer.Tracer, tracer),
		names: () => Effect.sync(() => spans.map(({ name }) => name)),
		paths: () => Effect.sync(() => spans.map(path)),
		spans,
		spansNamed: (name: string) => Effect.sync(() => spans.filter((span) => span.name === name).map(describeSpan)),
		tracer,
		// Exporters and assertions read a span's final attributes and status only once it ends, which can be after the effect that opened it returns.
		whenSpanEnds: (matches: (span: Tracer.NativeSpan) => boolean) =>
			Effect.suspend(() => {
				const span = spans.find(matches);
				const ended = span === undefined ? undefined : endings.get(span);
				return ended === undefined ? Effect.die(new Error("No recorded span matches; record it before waiting for its end.")) : Deferred.await(ended);
			}),
	};
});

export type SpanRecorder = Effect.Success<typeof spanRecorder>;
