import type { OtlpTraceRequest } from "#otlpTraceRequest.ts";
import { Writer } from "#Writer.ts";

type ResourceSpan = OtlpTraceRequest["resourceSpans"][number];
type ScopeSpan = ResourceSpan["scopeSpans"][number];
type Span = ScopeSpan["spans"][number];
type Attributes = Span["attributes"];
type Value = NonNullable<Attributes>[number]["value"];

function attributes(writer: Writer, field: number, items: Attributes) {
	for (const { key, value } of items ?? []) {
		writer.message(field, (kv) => {
			kv.text(1, key);
			kv.message(2, (any) => anyValue(any, value));
		});
	}
}

function anyValue(writer: Writer, item: Value) {
	if (typeof item.stringValue === "string") {
		writer.text(1, item.stringValue);
	} else if (typeof item.boolValue === "boolean") {
		writer.bool(2, item.boolValue);
	} else if (item.intValue !== undefined && item.intValue !== null) {
		writer.int64(3, item.intValue);
	} else if (typeof item.doubleValue === "number") {
		writer.double(4, item.doubleValue);
	} else if (item.arrayValue !== undefined) {
		writer.message(5, (array) => {
			for (const nested of item.arrayValue?.values ?? []) {
				array.message(1, (any) => anyValue(any, nested));
			}
		});
	} else if (item.kvlistValue !== undefined) {
		writer.message(6, (list) => attributes(list, 1, item.kvlistValue?.values));
	} else if (typeof item.bytesValue === "string") {
		writer.bytes(7, Uint8Array.fromBase64(item.bytesValue));
	}
}

function span(writer: Writer, item: Span) {
	writer.id(1, item.traceId);
	writer.id(2, item.spanId);
	writer.text(3, item.traceState);
	writer.id(4, item.parentSpanId);
	writer.text(5, item.name);
	writer.int(6, item.kind);
	writer.fixed64(7, item.startTimeUnixNano);
	writer.fixed64(8, item.endTimeUnixNano);
	attributes(writer, 9, item.attributes);
	writer.int(10, item.droppedAttributesCount);
	for (const event of item.events ?? []) {
		writer.message(11, (written) => {
			written.fixed64(1, event.timeUnixNano);
			written.text(2, event.name);
			attributes(written, 3, event.attributes);
			written.int(4, event.droppedAttributesCount);
		});
	}
	writer.int(12, item.droppedEventsCount);
	for (const link of item.links ?? []) {
		writer.message(13, (written) => {
			written.id(1, link.traceId);
			written.id(2, link.spanId);
			written.text(3, link.traceState);
			attributes(written, 4, link.attributes);
			written.int(5, link.droppedAttributesCount);
			written.fixed32(6, link.flags);
		});
	}
	writer.int(14, item.droppedLinksCount);
	if (item.status !== undefined) {
		writer.message(15, (status) => {
			status.text(2, item.status?.message);
			status.int(3, item.status?.code);
		});
	}
	writer.fixed32(16, item.flags);
}

// Railway's OTLP/HTTP receiver reads the trace and span ids of a JSON export as base64, the protobuf JSON mapping, and stores the hex ids that
// OTLP/JSON prescribes as zero. Protobuf carries the ids as bytes, so the browser's export goes on in that encoding.
export function protobufTraceRequest({ resourceSpans }: OtlpTraceRequest): Uint8Array {
	const writer = new Writer();
	for (const resourceSpan of resourceSpans) {
		writer.message(1, (written) => {
			written.message(1, (resource) => {
				attributes(resource, 1, resourceSpan.resource?.attributes);
				resource.int(2, resourceSpan.resource?.droppedAttributesCount);
			});
			for (const scopeSpan of resourceSpan.scopeSpans) {
				written.message(2, (scopes) => {
					if (scopeSpan.scope !== undefined) {
						scopes.message(1, (scope) => {
							scope.text(1, scopeSpan.scope?.name);
							scope.text(2, scopeSpan.scope?.version);
							attributes(scope, 3, scopeSpan.scope?.attributes);
							scope.int(4, scopeSpan.scope?.droppedAttributesCount);
						});
					}
					for (const item of scopeSpan.spans) {
						scopes.message(2, (writtenSpan) => span(writtenSpan, item));
					}
					scopes.text(3, scopeSpan.schemaUrl);
				});
			}
			written.text(3, resourceSpan.schemaUrl);
		});
	}
	return writer.finish();
}
