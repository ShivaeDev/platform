import { Effect, Layer } from "effect";
import type { OtlpResource, OtlpTracer } from "effect/observability";
import { OtlpSerialization } from "effect/observability";
import { maskedAddress } from "@shivaedev/errors/maskedPath.ts";
import { REDACTED, redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { type HostRedactionPolicy, RedactionPolicy, redactionForRpc } from "#RedactionPolicy.ts";

function attributeValue(value: OtlpResource.AnyValue, key: string, sensitive: SensitiveKey): OtlpResource.AnyValue {
	return {
		...value,
		...(typeof value.stringValue === "string" ? { stringValue: redactText(value.stringValue, sensitive, undefined, key) } : {}),
		...(value.arrayValue ? { arrayValue: { values: value.arrayValue.values.map((item) => attributeValue(item, key, sensitive)) } } : {}),
		...(value.kvlistValue ? { kvlistValue: { values: attributes(value.kvlistValue.values, sensitive) } } : {}),
	};
}
function attributes(values: OtlpResource.KeyValue[], sensitive: SensitiveKey): OtlpResource.KeyValue[] {
	return values.map(({ key, value }) => ({
		key,
		value: sensitive(key) ? { stringValue: REDACTED } : attributeValue(value, key, sensitive),
	}));
}

// A server span's path names the visitor's records by their ids, and its trace repeats it elsewhere, such as in a not-found failure's
// report. Its trace shows the route the request matched instead, or the path with each id masked.
type Span = OtlpTracer.TraceData["resourceSpans"][number]["scopeSpans"][number]["spans"][number];
function addressMasks(data: OtlpTracer.TraceData): (span: Span) => (text: string) => string {
	const paths = new Map<string, Map<string, string>>();
	for (const span of data.resourceSpans.flatMap(({ scopeSpans }) => scopeSpans.flatMap(({ spans }) => spans))) {
		const path = span.kind === 2 ? span.attributes.find(({ key }) => key === "url.path")?.value.stringValue : undefined;
		if (typeof path !== "string" || path === "" || path === "/") {
			continue;
		}
		const route = span.attributes.find(({ key }) => key === "http.route")?.value.stringValue ?? undefined;
		paths.set(span.traceId, (paths.get(span.traceId) ?? new Map()).set(path, maskedAddress(path, route)));
	}
	return (span) => (text) => [...(paths.get(span.traceId) ?? [])].reduce((masked, [path, shown]) => masked.replaceAll(path, shown), text);
}
function maskStrings(values: OtlpResource.KeyValue[], mask: (text: string) => string): OtlpResource.KeyValue[] {
	return values.map(({ key, value }) =>
		typeof value.stringValue === "string" ? { key, value: { ...value, stringValue: mask(value.stringValue) } } : { key, value },
	);
}

function spanName(span: { readonly name: string; readonly kind: number; readonly attributes: OtlpResource.KeyValue[] }) {
	if (span.kind === 2) {
		const method = span.attributes.find(({ key }) => key === "http.request.method")?.value.stringValue;
		const route = span.attributes.find(({ key }) => key === "http.route")?.value.stringValue;
		if (typeof method === "string") {
			return typeof route === "string" ? `${method} ${route}` : method;
		}
	}
	return span.name;
}

function redactTraces(data: OtlpTracer.TraceData, policy: HostRedactionPolicy): OtlpTracer.TraceData {
	const resourceSensitive = policy;
	const maskFor = addressMasks(data);
	return {
		...data,
		resourceSpans: data.resourceSpans.map((resource) => ({
			...resource,
			resource: { ...resource.resource, attributes: attributes(resource.resource.attributes, resourceSensitive) },
			scopeSpans: resource.scopeSpans.map((scope) => ({
				...scope,
				spans: scope.spans.map((span) => {
					const method = span.attributes.find(({ key }) => key === "rpc.method")?.value.stringValue;
					const sensitive = redactionForRpc(policy, method);
					const masked = maskFor(span);
					function text(value: string) {
						return redactText(masked(value), sensitive);
					}
					return {
						...span,
						attributes: attributes(maskStrings(span.attributes, masked), sensitive),
						events: span.events.map((event) => ({
							...event,
							attributes: attributes(maskStrings(event.attributes, masked), sensitive),
							name: text(event.name),
						})),
						links: span.links.map((link) => ({ ...link, attributes: attributes(link.attributes, sensitive) })),
						name: text(spanName(span)),
						status: { ...span.status, ...(span.status.message === undefined ? {} : { message: text(span.status.message) }) },
					};
				}),
			})),
		})),
	};
}
export const safeOtlpSerialization = Layer.effect(
	OtlpSerialization.OtlpSerialization,
	Effect.gen(function* () {
		const serialization = yield* OtlpSerialization.OtlpSerialization;
		const sensitive = yield* RedactionPolicy;
		return OtlpSerialization.OtlpSerialization.of({
			...serialization,
			traces: (data) => serialization.traces(redactTraces(data, sensitive)),
		});
	}),
);
