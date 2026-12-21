import { Schema } from "effect";
import { maskedAddress } from "@shivaedev/errors/maskedPath.ts";
import { redactBrowserText } from "@shivaedev/errors/redactBrowserText.ts";
import { REDACTED, redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";

// Only the fields modeled here reach the collector: decoding drops any other field, so nothing passes through unredacted.
const Fixed64 = Schema.Union([Schema.String, Schema.Number]);

interface AnyValue {
	readonly arrayValue?: { readonly values: readonly AnyValue[] } | undefined;
	readonly boolValue?: boolean | null | undefined;
	readonly bytesValue?: string | undefined;
	readonly doubleValue?: number | null | undefined;
	readonly intValue?: string | number | null | undefined;
	readonly kvlistValue?: { readonly values: readonly KeyValue[] } | undefined;
	readonly stringValue?: string | null | undefined;
}
interface KeyValue {
	readonly key: string;
	readonly value: AnyValue;
}
const AnyValue: Schema.Codec<AnyValue> = Schema.Struct({
	arrayValue: Schema.optional(Schema.Struct({ values: Schema.Array(Schema.suspend(() => AnyValue)) })),
	boolValue: Schema.optional(Schema.NullOr(Schema.Boolean)),
	bytesValue: Schema.optional(Schema.String),
	doubleValue: Schema.optional(Schema.NullOr(Schema.Number)),
	intValue: Schema.optional(Schema.NullOr(Fixed64)),
	kvlistValue: Schema.optional(Schema.Struct({ values: Schema.Array(Schema.suspend(() => KeyValue)) })),
	stringValue: Schema.optional(Schema.NullOr(Schema.String)),
});
const KeyValue: Schema.Codec<KeyValue> = Schema.Struct({ key: Schema.String, value: AnyValue });
const Attributes = Schema.optional(Schema.Array(KeyValue));
const Dropped = Schema.optional(Schema.Number);

const Span = Schema.Struct({
	attributes: Attributes,
	droppedAttributesCount: Dropped,
	droppedEventsCount: Dropped,
	droppedLinksCount: Dropped,
	endTimeUnixNano: Fixed64,
	events: Schema.optional(
		Schema.Array(Schema.Struct({ attributes: Attributes, droppedAttributesCount: Dropped, name: Schema.String, timeUnixNano: Fixed64 })),
	),
	flags: Schema.optional(Schema.Number),
	kind: Schema.optional(Schema.Number),
	links: Schema.optional(
		Schema.Array(
			Schema.Struct({
				attributes: Attributes,
				droppedAttributesCount: Dropped,
				flags: Schema.optional(Schema.Number),
				spanId: Schema.String,
				traceId: Schema.String,
				traceState: Schema.optional(Schema.String),
			}),
		),
	),
	name: Schema.String,
	parentSpanId: Schema.optional(Schema.String),
	spanId: Schema.String,
	startTimeUnixNano: Fixed64,
	status: Schema.optional(Schema.Struct({ code: Schema.optional(Schema.Number), message: Schema.optional(Schema.String) })),
	traceId: Schema.String,
	traceState: Schema.optional(Schema.String),
});

export const OtlpTraceRequest = Schema.Struct({
	resourceSpans: Schema.Array(
		Schema.Struct({
			resource: Schema.optional(Schema.Struct({ attributes: Attributes, droppedAttributesCount: Dropped })),
			schemaUrl: Schema.optional(Schema.String),
			scopeSpans: Schema.Array(
				Schema.Struct({
					schemaUrl: Schema.optional(Schema.String),
					scope: Schema.optional(
						Schema.Struct({
							attributes: Attributes,
							droppedAttributesCount: Dropped,
							name: Schema.optional(Schema.String),
							version: Schema.optional(Schema.String),
						}),
					),
					spans: Schema.Array(Span),
				}),
			),
		}),
	),
});
export type OtlpTraceRequest = typeof OtlpTraceRequest.Type;

type Mask = (text: string, sensitive: SensitiveKey, key: string) => string;

function plainText(text: string, sensitive: SensitiveKey, key: string) {
	return redactText(text, sensitive, undefined, key);
}

function redactValue(value: AnyValue, key: string, sensitive: SensitiveKey, mask: Mask): AnyValue {
	if (typeof value.stringValue === "string") {
		return { stringValue: mask(value.stringValue, sensitive, key) };
	}
	if (value.arrayValue !== undefined) {
		return { arrayValue: { values: value.arrayValue.values.map((item) => redactValue(item, key, sensitive, mask)) } };
	}
	if (value.kvlistValue !== undefined) {
		return { kvlistValue: { values: redactAttributes(value.kvlistValue.values, sensitive, mask) } };
	}
	// Bytes are opaque, so they cannot be checked for secrets.
	return value.bytesValue === undefined ? value : { stringValue: REDACTED };
}
const ADDRESS_KEYS = new Set(["http.target", "http.url", "url.full", "url.path"]);

function addressless(value: AnyValue, key: string): AnyValue {
	return ADDRESS_KEYS.has(key) && typeof value.stringValue === "string" ? { stringValue: maskedAddress(value.stringValue) } : value;
}
function redactAttributes(attributes: readonly KeyValue[], sensitive: SensitiveKey, mask: Mask): KeyValue[] {
	return attributes.map(({ key, value }) => ({
		key,
		value: sensitive(key) ? { stringValue: REDACTED } : redactValue(addressless(value, key), key, sensitive, mask),
	}));
}
function redactOptional<T extends { readonly attributes?: readonly KeyValue[] | undefined }>(
	item: T,
	sensitive: SensitiveKey,
	mask: Mask = plainText,
): T {
	return item.attributes === undefined ? item : { ...item, attributes: redactAttributes(item.attributes, sensitive, mask) };
}

export function redactTraceRequest(request: OtlpTraceRequest, sensitive: SensitiveKey): OtlpTraceRequest {
	return {
		resourceSpans: request.resourceSpans.map((resourceSpan) => ({
			...resourceSpan,
			...(resourceSpan.resource === undefined ? {} : { resource: redactOptional(resourceSpan.resource, sensitive) }),
			scopeSpans: resourceSpan.scopeSpans.map((scopeSpan) => ({
				...scopeSpan,
				...(scopeSpan.scope === undefined ? {} : { scope: redactOptional(scopeSpan.scope, sensitive) }),
				spans: scopeSpan.spans.map((span) => ({
					...redactOptional(span, sensitive),
					...(span.events === undefined ? {} : { events: span.events.map((event) => redactOptional(event, sensitive, redactBrowserText)) }),
					...(span.links === undefined ? {} : { links: span.links.map((link) => redactOptional(link, sensitive)) }),
					...(span.status?.message === undefined ? {} : { status: { ...span.status, message: redactBrowserText(span.status.message, sensitive) } }),
				})),
			})),
		})),
	};
}
