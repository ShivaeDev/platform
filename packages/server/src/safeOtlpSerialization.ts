import { Effect, Layer } from "effect";
import { OtlpSerialization, type OtlpTracer } from "effect/observability";
import { RedactionPolicy } from "#RedactionPolicy.ts";
import { redactAttributes } from "#redactAttributes.ts";

type Span = OtlpTracer.TraceData["resourceSpans"][number]["scopeSpans"][number]["spans"][number];
const SERVER = 2;

// Effect names the span of a request before it knows the route, and a span's name cannot change.
function spanName({ attributes, kind, name }: Pick<Span, "attributes" | "kind" | "name">) {
	const [method, route] = ["http.request.method", "http.route"].map(
		(key) => attributes.find((attribute) => attribute.key === key)?.value.stringValue,
	);
	if (kind !== SERVER || typeof method !== "string") {
		return name;
	}
	return typeof route === "string" ? `${method} ${route}` : method;
}

// The tracer has masked each span. The resource, to which Effect adds OTEL_RESOURCE_ATTRIBUTES by itself, is first seen here.
export const safeOtlpSerialization = Layer.effect(
	OtlpSerialization.OtlpSerialization,
	Effect.gen(function* () {
		const serialization = yield* OtlpSerialization.OtlpSerialization;
		const sensitive = yield* RedactionPolicy;
		return OtlpSerialization.OtlpSerialization.of({
			...serialization,
			traces: ({ resourceSpans }) =>
				serialization.traces({
					resourceSpans: resourceSpans.map(({ resource, scopeSpans }) => ({
						resource: { ...resource, attributes: redactAttributes(resource.attributes, { sensitive }) },
						scopeSpans: scopeSpans.map(({ scope, spans }) => ({
							scope,
							spans: spans.map((span) => ({ ...span, name: spanName(span) })),
						})),
					})),
				}),
		});
	}),
);
