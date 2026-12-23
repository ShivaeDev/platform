import { Effect, Layer } from "effect";
import type { OtlpResource, OtlpTracer } from "effect/observability";
import { OtlpSerialization } from "effect/observability";
import { redactText } from "@shivaedev/errors/sensitive.ts";
import { type HostRedactionPolicy, RedactionPolicy, redactionForTrace } from "#RedactionPolicy.ts";
import { redactAttributes } from "#redactAttributes.ts";

type Span = OtlpTracer.TraceData["resourceSpans"][number]["scopeSpans"][number]["spans"][number];
function attributeOf(span: Pick<Span, "attributes">, key: string) {
	return span.attributes.find((attribute) => attribute.key === key)?.value.stringValue ?? undefined;
}
const LOOPBACK = /^(?:127\.|::1$|::ffff:127\.)/u;

// A server span's client address is the visitor's own, unless the request came from this machine or through the trusted proxy.
function withoutVisitorAddress(span: Span, trustedPeer: (address: string) => boolean): OtlpResource.KeyValue[] {
	return span.kind === 2
		? span.attributes.filter(
				({ key, value }) =>
					key !== "client.address" || (typeof value.stringValue === "string" && (LOOPBACK.test(value.stringValue) || trustedPeer(value.stringValue))),
			)
		: span.attributes;
}
function spanName(span: Pick<Span, "attributes" | "kind" | "name">) {
	if (span.kind === 2) {
		const method = attributeOf(span, "http.request.method");
		const route = attributeOf(span, "http.route");
		if (method !== undefined) {
			return route === undefined ? method : `${method} ${route}`;
		}
	}
	return span.name;
}

function redactTraces(data: OtlpTracer.TraceData, policy: HostRedactionPolicy, trustedPeer: (address: string) => boolean): OtlpTracer.TraceData {
	return {
		...data,
		resourceSpans: data.resourceSpans.map((resource) => ({
			...resource,
			resource: { ...resource.resource, attributes: redactAttributes(resource.resource.attributes, { sensitive: policy }) },
			scopeSpans: resource.scopeSpans.map((scope) => ({
				...scope,
				spans: scope.spans.map((span) => {
					const method = attributeOf(span, "rpc.method");
					const sensitive = redactionForTrace(policy, method);
					function text(value: string) {
						return redactText(value, sensitive);
					}
					return {
						...span,
						attributes: redactAttributes(withoutVisitorAddress(span, trustedPeer), { route: attributeOf(span, "http.route"), sensitive }),
						events: span.events.map((event) => ({
							...event,
							attributes: redactAttributes(event.attributes, { sensitive }),
							name: text(event.name),
						})),
						links: span.links.map((link) => ({ ...link, attributes: redactAttributes(link.attributes, { sensitive }) })),
						name: text(spanName(span)),
						status: { ...span.status, ...(span.status.message === undefined ? {} : { message: text(span.status.message) }) },
					};
				}),
			})),
		})),
	};
}
export function safeOtlpSerialization(trustedPeer: (address: string) => boolean) {
	return Layer.effect(
		OtlpSerialization.OtlpSerialization,
		Effect.gen(function* () {
			const serialization = yield* OtlpSerialization.OtlpSerialization;
			const sensitive = yield* RedactionPolicy;
			return OtlpSerialization.OtlpSerialization.of({
				...serialization,
				traces: (data) => serialization.traces(redactTraces(data, sensitive, trustedPeer)),
			});
		}),
	);
}
// Measured: the files of #3295.
// Measured: the files of #3295.
