import { Layer, Option, Tracer } from "effect";

function path(span: Tracer.AnySpan): string {
	if (span._tag === "ExternalSpan") {
		return "external";
	}
	return Option.match(span.parent, { onNone: () => span.name, onSome: (parent) => `${path(parent)} > ${span.name}` });
}

export function spanRecorder() {
	const spans: Tracer.NativeSpan[] = [];
	const tracer = Tracer.make({
		span: (options) => {
			const span = new Tracer.NativeSpan(options);
			spans.push(span);
			return span;
		},
	});
	return {
		layer: Layer.succeed(Tracer.Tracer, tracer),
		paths: () => spans.map(path),
	};
}
