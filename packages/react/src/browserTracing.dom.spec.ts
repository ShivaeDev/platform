import { expect } from "vitest";
import { browserTracesStory, refusingTraceRoute, withoutTraceRoute } from "#test/browser-traces/story.ts";

for (const event of ["pagehide", "visibilitychange"] as const) {
	browserTracesStory.it(
		`a span that ended before the export interval reaches the host's trace route when the page fires ${event}`,
		[],
		function* ({ endSpan, exported, exports, hide }) {
			yield* endSpan("note saved");
			expect(yield* exports()).toBe(0);

			yield* hide(event);

			expect(yield* exported()).toStrictEqual({ keepalive: [true], spans: ["notes-web: note saved"] });
		},
	);
}

browserTracesStory.it(
	"a host without the browser trace route gets one export and the page one warning, then tracing stays off",
	[withoutTraceRoute],
	function* ({ endSpan, exports, flushes, minutesPass, warnings }) {
		yield* endSpan("note saved");
		yield* flushes();
		yield* minutesPass(2);
		yield* endSpan("note deleted");
		yield* flushes();

		expect({ exports: yield* exports(), warnings: yield* warnings() }).toStrictEqual({
			exports: 1,
			warnings: ["the host serves no browser trace route (enable browserTraces on the host); browser tracing is off for this page"],
		});
	},
);

browserTracesStory.it("a host that serves the browser trace route keeps receiving exports", [], function* ({ endSpan, exports, flushes, warnings }) {
	yield* endSpan("note saved");
	yield* flushes();
	yield* endSpan("note deleted");
	yield* flushes();

	expect({ exports: yield* exports(), warnings: yield* warnings() }).toStrictEqual({ exports: 2, warnings: [] });
});

browserTracesStory.it(
	"a browser trace route that refuses an export leaves Effect's exporter to try again, because only a missing route turns tracing off",
	[refusingTraceRoute],
	function* ({ endSpan, exports, flushes, minutesPass, warnings }) {
		yield* endSpan("note saved");
		yield* flushes();
		yield* minutesPass(2);
		yield* endSpan("note deleted");
		yield* flushes();

		expect({ exports: yield* exports(), warnings: yield* warnings() }).toStrictEqual({
			exports: 2,
			warnings: ["Disabling exporter for 60 seconds", "Disabling exporter for 60 seconds"],
		});
	},
);
