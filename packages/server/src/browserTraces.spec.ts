import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserTraceExport, hiddenBytes } from "#test/app-host/browserTraceExport.ts";
import { collector } from "#test/app-host/collector.ts";
import { browserTraces } from "#test/app-host/diagnostics.ts";
import { host } from "#test/app-host/story.ts";

const proxied = [collector({ env: { "OTEL_EXPORTER_OTLP_HEADERS": "x-collector-token=server-side-token" } }), browserTraces];

host.it(
	"a browser span exported as OTLP JSON reaches the collector through the host with its sensitive values masked and the server's credentials added",
	proxied,
	function* ({ exportBrowserSpan, exportMentions, exports }) {
		yield* exportBrowserSpan();

		yield* outcomes([
			[
				"kept text",
				() => exportMentions("browser render", "browser-app", "kept-browser-note", "<redacted>"),
				["browser render", "browser-app", "kept-browser-note", "<redacted>"],
			],
			["leaked secrets", () => exportMentions("hidden-"), []],
			["collector tokens", () => Effect.map(exports(), (received) => received.map(({ token }) => token)), ["server-side-token"]],
		]);
	},
);

host.it(
	"secrets nested in arrays, key-value lists, bytes, events, links and status messages of a browser export are masked before the collector sees them",
	proxied,
	function* ({ exportMentions, postBrowserTraces }) {
		yield* outcomes([
			["answer", () => postBrowserTraces(browserTraceExport), HttpStatus.fromLiteral("OK")],
			["kept text", () => exportMentions("nested render", "kept-nested-note", "kept-event"), ["nested render", "kept-nested-note", "kept-event"]],
			["leaked secrets", () => exportMentions("hidden-", hiddenBytes), []],
		]);
	},
);

for (const { body, contentType, name, status } of [
	{
		body: "\u0000",
		contentType: "application/x-protobuf",
		name: "a protobuf export, which the host cannot redact unread,",
		status: "UnsupportedMediaType",
	},
	{
		body: JSON.stringify({ secret: "hidden-unmodeled" }),
		contentType: "application/json",
		name: "a body that is not an OTLP trace request",
		status: "BadRequest",
	},
	{
		body: JSON.stringify({ padding: "x".repeat(600 * 1024), resourceSpans: [] }),
		contentType: "application/json",
		name: "a body over 512 KiB",
		status: "PayloadTooLarge",
	},
] as const) {
	host.it(
		`${name} is refused with ${HttpStatus.fromLiteral(status)} and nothing reaches the collector`,
		proxied,
		function* ({ exports, postBrowserTraces }) {
			yield* outcomes([
				["answer", () => postBrowserTraces(body, contentType), HttpStatus.fromLiteral(status)],
				["collector exports", () => exports(), []],
			]);
		},
	);
}

const TRACE_LIMIT_BYTES = 512 * 1024;

host.it(
	"a browser export over 512 KiB is refused with the problem detail every oversized request body gets",
	proxied,
	function* ({ postBrowserTracesDetail }) {
		const oversized = JSON.stringify({ padding: "x".repeat(TRACE_LIMIT_BYTES), resourceSpans: [] });

		expect(yield* postBrowserTracesDetail(oversized)).toBe(`Request bodies are limited to ${TRACE_LIMIT_BYTES} bytes`);
	},
);

host.it("without the browserTraces option the host serves no browser trace route", [collector()], function* ({ postBrowserTraces }) {
	expect(yield* postBrowserTraces(JSON.stringify({ resourceSpans: [] }))).toBe(HttpStatus.fromLiteral("NotFound"));
});

host.it(
	"with browserTraces but no OTLP endpoint configured the host accepts a browser export with 204 and drops it",
	[browserTraces],
	function* ({ postBrowserTraces }) {
		expect(yield* postBrowserTraces(browserTraceExport)).toBe(HttpStatus.fromLiteral("NoContent"));
	},
);

host.it(
	"with browserTraces but no OTLP endpoint configured the host still refuses a foreign origin's export with 403",
	[browserTraces],
	function* ({ request }) {
		const answer = yield* request("/_platform/otlp/v1/traces", {
			body: browserTraceExport,
			headers: { "content-type": "application/json", origin: "https://reader.example" },
			method: "POST",
		});
		expect(answer.status).toBe(HttpStatus.fromLiteral("Forbidden"));
	},
);
