import { Effect } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserTraceExport, hiddenBytes } from "#test/app-host/browserTraceExport.ts";
import { takesPageTraces, traced } from "#test/notes-app/reporting.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { trustsProxy } from "#test/notes-app/traits.ts";

const PROBLEM = "application/problem+json";
const proxied = [traced({ env: { "OTEL_EXPORTER_OTLP_HEADERS": "x-collector-token=server-side-token" } }), takesPageTraces];

notesApp.it(
	"a page's trace reaches the collector under the app's own credentials, with the secrets, quoted text and ids masked in every place a span can hold them",
	proxied,
	function* ({ exportMentions, exports, postsPageTrace, tracesPage }) {
		const kept = ["page render", "notes-page", "kept-page-note", "nested render", "kept-nested-note", "kept-event", "/orders/:id/items"];

		yield* tracesPage();

		yield* outcomes([
			["answer", () => postsPageTrace(browserTraceExport), { status: HttpStatus.fromLiteral("OK") }],
			["kept text", () => exportMentions(...kept), kept],
			["leaked secrets", () => exportMentions("hidden-", hiddenBytes), []],
			["collector tokens", () => Effect.map(exports(), (received) => received.map(({ token }) => token)), ["server-side-token", "server-side-token"]],
		]);
	},
);

notesApp.it(
	"a page's trace that the app cannot read and mask, or over 512 KiB, is refused and never reaches the collector",
	proxied,
	function* ({ exports, postsPageTrace }) {
		yield* outcomes([
			[
				"protobuf",
				() => postsPageTrace("\u0000", "application/x-protobuf"),
				{
					body: expect.stringContaining("Browser traces are accepted only as OTLP JSON"),
					contentType: PROBLEM,
					status: HttpStatus.fromLiteral("UnsupportedMediaType"),
				},
			],
			[
				"not a trace",
				() => postsPageTrace(JSON.stringify({ resourceSpans: [{ scopeSpans: "hidden-unmodeled" }] })),
				{
					body: expect.stringContaining("The body is not an OTLP JSON trace export"),
					contentType: PROBLEM,
					status: HttpStatus.fromLiteral("BadRequest"),
				},
			],
			[
				"over 512 KiB",
				() => postsPageTrace(JSON.stringify({ padding: "x".repeat(600 * 1024), resourceSpans: [] })),
				{
					body: expect.stringContaining("Request bodies are limited to 524288 bytes"),
					contentType: PROBLEM,
					status: HttpStatus.fromLiteral("PayloadTooLarge"),
				},
			],
			["collector exports", () => exports(), []],
		]);
	},
);

notesApp.it(
	"an app without a collector takes its pages' traces and drops them, and still refuses another site's",
	[takesPageTraces, trustsProxy("127.0.0.1")],
	function* ({ pagePosts, postsPageTrace }) {
		yield* outcomes([
			["its page's", () => postsPageTrace(browserTraceExport), { status: HttpStatus.fromLiteral("NoContent") }],
			["another site's", () => pagePosts("trace", "https://reader.example"), { status: HttpStatus.fromLiteral("Forbidden") }],
		]);
	},
);

notesApp.it("an app that did not ask for its pages' traces passes none on to its collector", [traced()], function* ({ exports, postsPageTrace }) {
	yield* outcomes([
		["answer", () => postsPageTrace(browserTraceExport), { status: HttpStatus.fromLiteral("NotFound") }],
		["collector exports", () => exports(), []],
	]);
});
