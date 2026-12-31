import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserTraceExport, hiddenBytes } from "#test/notes-app/browserTraceExport.ts";
import { notesApp } from "#test/notes-app/story.ts";
import { traced, trustsProxy } from "#test/notes-app/traits.ts";

const TOKEN = { "x-collector-token": "server-side-token" };
const PROBLEM = "application/problem+json";
const proxied = [traced({ env: { "OTEL_EXPORTER_OTLP_HEADERS": "x-collector-token=server-side-token" } })];

notesApp.it(
	"a page's trace reaches the collector under the app's own credentials, with the secrets, quoted text and ids masked in every place a span can hold them",
	proxied,
	function* ({ collected, leaks, postsPageTrace, saidIn, tracesPage }) {
		const kept = ["page render", "notes-page", "kept-page-note", "nested render", "kept-nested-note", "kept-event", "/orders/:id/items"];

		yield* tracesPage();

		yield* outcomes([
			["answer", () => postsPageTrace(browserTraceExport), { status: HttpStatus.fromLiteral("OK") }],
			["kept text", () => saidIn(...kept), ["trace"]],
			["leaked secrets", () => leaks("hidden-", hiddenBytes), []],
			["collector tokens", () => collected(), [{ headers: TOKEN }, { headers: TOKEN }]],
		]);
	},
);

notesApp.it(
	"a page's trace that the app cannot read and mask, or over 512 KiB, is refused and never reaches the collector",
	proxied,
	function* ({ collected, postsPageTrace }) {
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
			["collector exports", () => collected(), []],
		]);
	},
);

notesApp.it(
	"an app without a collector takes its pages' traces and drops them, and still refuses another site's",
	[trustsProxy("127.0.0.1")],
	function* ({ pagePosts, postsPageTrace }) {
		yield* outcomes([
			["its page's", () => postsPageTrace(browserTraceExport), { status: HttpStatus.fromLiteral("NoContent") }],
			["another site's", () => pagePosts("trace", "https://reader.example"), { status: HttpStatus.fromLiteral("Forbidden") }],
		]);
	},
);
