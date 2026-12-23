import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { otlpApp } from "#test/otlpApp.ts";

const LINK = {
	attributes: [{ key: "detail", value: { stringValue: "link value" } }],
	spanId: "1234567890abcdef",
	traceId: "1234567890abcdef1234567890abcdef",
};

for (const [format, contentType] of [
	["JSON", "application/json"],
	["protobuf", "application/x-protobuf"],
] as const) {
	otlpApp(format === "protobuf").it(
		`reads the spans, requests and raw bytes of a ${format} exporter`,
		[],
		function* ({ exportedSpan, exportedSpanNames, exportRequests, exportsCarrying, tracedIds, tracesFailure, tracesWork, shutsDown }) {
			yield* tracesWork();
			yield* tracesFailure();
			yield* shutsDown();

			yield* outcomes([
				["span names", () => exportedSpanNames(), ["child", "failed", "parent"]],
				["the ids of a span", () => exportedSpan("child"), { ...(yield* tracedIds()) }],
				[
					"the content of a span",
					() => exportedSpan("child"),
					{
						attributes: expect.arrayContaining([
							{ key: "count", value: { intValue: "42" } },
							{ key: "negative", value: { intValue: "-12" } },
							{ key: "fractional", value: { doubleValue: 1.5 } },
							{ key: "flag", value: { boolValue: true } },
							{ key: "tags", value: { arrayValue: { values: [{ stringValue: "one" }, { stringValue: "two" }] } } },
						]),
						events: [{ attributes: [{ key: "detail", value: { stringValue: "event value" } }], name: "received", timeUnixNano: "123" }],
						kind: 3,
						links: [LINK],
						resourceAttributes: expect.arrayContaining([{ key: "service.name", value: { stringValue: "story-exporter" } }]),
						status: { code: 0 },
					},
				],
				["a failed span", () => exportedSpan("failed"), { status: { code: 2, message: "failed work" } }],
				["requests", () => exportRequests(), Array.from({ length: 3 }, () => `/v1/traces as ${contentType} with token "collector secret"`)],
				["bodies with the header's secret", () => exportsCarrying("collector secret"), 0],
				["bodies with the span's attribute", () => exportsCarrying("raw-export-secret"), 1],
			]);
		},
	);
}
