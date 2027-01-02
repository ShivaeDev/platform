import { Schema } from "effect";
import type { OtlpTracer } from "effect/observability";
import { redactBrowserText } from "@shivaedev/errors/redactBrowserText.ts";
import { redactText, type SensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { redactAttributes } from "#redactAttributes.ts";

// Only the fields modeled here reach the collector: decoding drops any other field, so nothing passes through unredacted.
const UnsignedInt64 = Schema.Union([Schema.String.check(Schema.isPattern(/^\d+$/u)), Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))]);
const SignedInt64 = Schema.Union([Schema.String.check(Schema.isPattern(/^-?\d+$/u)), Schema.Int]);
const StatusCode = Schema.Literals([0, 1, 2]);
const Dropped = Schema.optional(Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)));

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
	doubleValue: Schema.optionalKey(Schema.NullOr(Schema.Finite)),
	intValue: Schema.optionalKey(Schema.NullOr(SignedInt64)),
	kvlistValue: Schema.optionalKey(Schema.Struct({ values: Schema.Array(Schema.suspend(() => KeyValue)) })),
	stringValue: Schema.optionalKey(Schema.NullOr(Schema.String)),
});
const KeyValue: Schema.Codec<KeyValue> = Schema.Struct({ key: Schema.String, value: AnyValue });
const Attributes = Schema.optional(Schema.Array(KeyValue));

const Span = Schema.Struct({
	attributes: Attributes,
	droppedAttributesCount: Dropped,
	droppedEventsCount: Dropped,
	droppedLinksCount: Dropped,
	endTimeUnixNano: UnsignedInt64,
	events: Schema.optional(
		Schema.Array(Schema.Struct({ attributes: Attributes, droppedAttributesCount: Dropped, name: Schema.String, timeUnixNano: UnsignedInt64 })),
	),
	kind: Schema.optional(Schema.Int),
	links: Schema.optional(
		Schema.Array(
			Schema.Struct({
				attributes: Attributes,
				droppedAttributesCount: Dropped,
				spanId: Schema.String,
				traceId: Schema.String,
			}),
		),
	),
	name: Schema.String,
	parentSpanId: Schema.optional(Schema.String),
	spanId: Schema.String,
	startTimeUnixNano: UnsignedInt64,
	status: Schema.optional(Schema.Struct({ code: Schema.optional(StatusCode), message: Schema.optional(Schema.String) })),
	traceId: Schema.String,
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

function redactSpan(span: typeof Span.Type, sensitive: SensitiveKey): OtlpTracer.OtlpSpan {
	return {
		attributes: redactAttributes(span.attributes ?? [], { sensitive }),
		droppedAttributesCount: span.droppedAttributesCount ?? 0,
		droppedEventsCount: span.droppedEventsCount ?? 0,
		droppedLinksCount: span.droppedLinksCount ?? 0,
		endTimeUnixNano: String(span.endTimeUnixNano),
		events: (span.events ?? []).map((event) => ({
			attributes: redactAttributes(event.attributes ?? [], { mask: redactBrowserText, sensitive }),
			droppedAttributesCount: event.droppedAttributesCount ?? 0,
			name: redactText(event.name, sensitive),
			timeUnixNano: String(event.timeUnixNano),
		})),
		kind: span.kind ?? 0,
		links: (span.links ?? []).map((link) => ({
			attributes: redactAttributes(link.attributes ?? [], { sensitive }),
			droppedAttributesCount: link.droppedAttributesCount ?? 0,
			spanId: link.spanId,
			traceId: link.traceId,
		})),
		name: redactText(span.name, sensitive),
		parentSpanId: span.parentSpanId,
		spanId: span.spanId,
		startTimeUnixNano: String(span.startTimeUnixNano),
		status: {
			code: span.status?.code ?? 0,
			...(span.status?.message === undefined ? {} : { message: redactBrowserText(span.status.message, sensitive) }),
		},
		traceId: span.traceId,
	};
}

export function redactTraceRequest(request: OtlpTraceRequest, sensitive: SensitiveKey): OtlpTracer.TraceData {
	return {
		resourceSpans: request.resourceSpans.map((resourceSpan) => ({
			resource: {
				attributes: redactAttributes(resourceSpan.resource?.attributes ?? [], { sensitive }),
				droppedAttributesCount: resourceSpan.resource?.droppedAttributesCount ?? 0,
			},
			...(resourceSpan.schemaUrl === undefined ? {} : { schemaUrl: resourceSpan.schemaUrl }),
			scopeSpans: resourceSpan.scopeSpans.map((scopeSpan) => ({
				...(scopeSpan.schemaUrl === undefined ? {} : { schemaUrl: scopeSpan.schemaUrl }),
				scope: {
					name: scopeSpan.scope?.name ?? "",
					...(scopeSpan.scope?.version === undefined ? {} : { version: scopeSpan.scope.version }),
				},
				spans: scopeSpan.spans.map((span) => redactSpan(span, sensitive)),
			})),
		})),
	};
}
