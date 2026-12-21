import { Effect, Layer } from "effect";
import type { OtlpResource, OtlpTracer } from "effect/observability";
import { OtlpSerialization } from "effect/observability";
import { maskedAddress } from "@shivaedev/errors/maskedPath.ts";
import { REDACTED, redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { type HostRedactionPolicy, RedactionPolicy, redactionForTrace } from "#RedactionPolicy.ts";
import { type TraceAddressBook, TraceAddresses } from "#traceAddresses.ts";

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

type Span = OtlpTracer.TraceData["resourceSpans"][number]["scopeSpans"][number]["spans"][number];
function attributeOf(span: Span, key: string) {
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
const ADDRESS_KEYS = new Set(["http.target", "http.url", "url.full", "url.path"]);

function maskStrings(values: OtlpResource.KeyValue[], mask: (text: string) => string, route?: string): OtlpResource.KeyValue[] {
	return values.map(({ key, value }) => {
		if (typeof value.stringValue !== "string") {
			return { key, value };
		}
		const masked = mask(value.stringValue);
		return { key, value: { ...value, stringValue: ADDRESS_KEYS.has(key) ? maskedAddress(masked, route) : masked } };
	});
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

function redactTraces(
	data: OtlpTracer.TraceData,
	policy: HostRedactionPolicy,
	{ mask, record }: Pick<TraceAddressBook, "mask" | "record">,
	trustedPeer: (address: string) => boolean,
): OtlpTracer.TraceData {
	for (const span of data.resourceSpans.flatMap(({ scopeSpans }) => scopeSpans.flatMap(({ spans }) => spans))) {
		if (span.kind === 2) {
			record(span.traceId, attributeOf(span, "url.path"), attributeOf(span, "http.route"));
		}
	}
	const resourceSensitive = policy;
	return {
		...data,
		resourceSpans: data.resourceSpans.map((resource) => ({
			...resource,
			resource: { ...resource.resource, attributes: attributes(resource.resource.attributes, resourceSensitive) },
			scopeSpans: resource.scopeSpans.map((scope) => ({
				...scope,
				spans: scope.spans.map((span) => {
					const method = span.attributes.find(({ key }) => key === "rpc.method")?.value.stringValue;
					const sensitive = redactionForTrace(policy, method);
					const masked = mask(span.traceId);
					function text(value: string) {
						return redactText(masked(value), sensitive);
					}
					return {
						...span,
						attributes: attributes(maskStrings(withoutVisitorAddress(span, trustedPeer), masked, attributeOf(span, "http.route")), sensitive),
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
export function safeOtlpSerialization(trustedPeer: (address: string) => boolean) {
	return Layer.effect(
		OtlpSerialization.OtlpSerialization,
		Effect.gen(function* () {
			const serialization = yield* OtlpSerialization.OtlpSerialization;
			const sensitive = yield* RedactionPolicy;
			const addresses = yield* TraceAddresses;
			return OtlpSerialization.OtlpSerialization.of({
				...serialization,
				traces: (data) => serialization.traces(redactTraces(data, sensitive, addresses, trustedPeer)),
			});
		}),
	);
}
