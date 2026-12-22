import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { lifecycle, otlpApp } from "#test/otlpApp.ts";

const LINK = {
	attributes: [{ key: "detail", value: { stringValue: "link value" } }],
	spanId: "1234567890abcdef",
	traceId: "1234567890abcdef1234567890abcdef",
};
const MALFORMED = Buffer.from([0x0a, 0xff]);
const EMPTY = Buffer.from("{}");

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

lifecycle.it("answers and keeps every request, the ones it refuses too, until its scope closes", [], function* ({ closesReceiver, received, sends }) {
	yield* outcomes([
		["malformed JSON", () => sends("/v1/traces", "application/json", MALFORMED), "HTTP 400"],
		["malformed protobuf", () => sends("/v1/traces", "application/x-protobuf", MALFORMED), "HTTP 400"],
		["another path", () => sends("/wrong", "application/json", EMPTY), "HTTP 404"],
		["another content type", () => sends("/v1/traces", "text/plain", EMPTY), "HTTP 415"],
		["JSON with a charset", () => sends("/v1/traces", "application/json; charset=utf-8", EMPTY), "HTTP 200"],
		[
			"the requests",
			() => received(),
			[
				"/v1/traces as application/json: <0a ff>",
				"/v1/traces as application/x-protobuf: <0a ff>",
				"/wrong as application/json: {}",
				"/v1/traces as text/plain: {}",
				"/v1/traces as application/json; charset=utf-8: {}",
			],
		],
	]);

	yield* closesReceiver();

	expect(yield* sends("/v1/traces", "application/json", EMPTY)).toBe("connection refused");
});
