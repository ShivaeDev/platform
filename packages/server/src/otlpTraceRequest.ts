import { Schema } from "effect";
import { redactBrowserText } from "@shivaedev/errors/redactBrowserText.ts";
import { redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { redactAttributes } from "#redactAttributes.ts";

// Only the fields modeled here reach the collector: decoding drops any other field, so nothing passes through unredacted.
const Fixed64 = Schema.Union([Schema.String, Schema.Number]);

interface AnyValue {
	readonly arrayValue?: { readonly values: readonly AnyValue[] };
	readonly boolValue?: boolean | null;
	readonly bytesValue?: string;
	readonly doubleValue?: number | null;
	readonly intValue?: string | number | null;
	readonly kvlistValue?: { readonly values: readonly KeyValue[] };
	readonly stringValue?: string | null;
}
interface KeyValue {
	readonly key: string;
	readonly value: AnyValue;
}
const AnyValue: Schema.Codec<AnyValue> = Schema.Struct({
	arrayValue: Schema.optionalKey(Schema.Struct({ values: Schema.Array(Schema.suspend(() => AnyValue)) })),
	boolValue: Schema.optionalKey(Schema.NullOr(Schema.Boolean)),
	bytesValue: Schema.optionalKey(Schema.String),
	doubleValue: Schema.optionalKey(Schema.NullOr(Schema.Number)),
	intValue: Schema.optionalKey(Schema.NullOr(Fixed64)),
	kvlistValue: Schema.optionalKey(Schema.Struct({ values: Schema.Array(Schema.suspend(() => KeyValue)) })),
	stringValue: Schema.optionalKey(Schema.NullOr(Schema.String)),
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

function redactOptional<T extends { readonly attributes?: readonly KeyValue[] | undefined }>(
	item: T,
	sensitive: SensitiveKey,
	mask?: typeof redactBrowserText,
): T {
	return item.attributes === undefined ? item : { ...item, attributes: redactAttributes(item.attributes, { mask, sensitive }) };
}

function redactSpan(span: typeof Span.Type, sensitive: SensitiveKey): typeof Span.Type {
	return {
		...redactOptional(span, sensitive),
		...(span.events === undefined
			? {}
			: {
					events: span.events.map((event) => ({ ...redactOptional(event, sensitive, redactBrowserText), name: redactText(event.name, sensitive) })),
				}),
		...(span.links === undefined ? {} : { links: span.links.map((link) => redactOptional(link, sensitive)) }),
		...(span.status?.message === undefined ? {} : { status: { ...span.status, message: redactBrowserText(span.status.message, sensitive) } }),
		name: redactText(span.name, sensitive),
	};
}

export function redactTraceRequest(request: OtlpTraceRequest, sensitive: SensitiveKey): OtlpTraceRequest {
	return {
		resourceSpans: request.resourceSpans.map((resourceSpan) => ({
			...resourceSpan,
			...(resourceSpan.resource === undefined ? {} : { resource: redactOptional(resourceSpan.resource, sensitive) }),
			scopeSpans: resourceSpan.scopeSpans.map((scopeSpan) => ({
				...scopeSpan,
				...(scopeSpan.scope === undefined ? {} : { scope: redactOptional(scopeSpan.scope, sensitive) }),
				spans: scopeSpan.spans.map((span) => redactSpan(span, sensitive)),
			})),
		})),
	};
}
// Measured: the files of #3295.
// Measured: the files of #3295.
