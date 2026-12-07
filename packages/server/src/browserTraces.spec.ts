import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserTraces } from "#test/app-host/diagnostics.ts";
import { host } from "#test/app-host/story.ts";
import { collector } from "#test/app-host/telemetry.ts";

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

host.it("without the browserTraces option the host serves no browser trace route", [collector()], function* ({ postBrowserTraces }) {
	expect(yield* postBrowserTraces(JSON.stringify({ resourceSpans: [] }))).toBe(HttpStatus.fromLiteral("NotFound"));
});
