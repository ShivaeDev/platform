import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { browserTracesStory, refusingTraceRoute, withoutTraceRoute } from "#test/browser-traces/story.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const WORK = ["note saved", "note deleted"];

notesApp.it(
	"an operator finds what the server did for each of alice's clicks in a trace of its own",
	[has("alice", note("Buy milk")), opens("alice", "/notes/1")],
	function* ({ alice, theServer }) {
		yield* alice.types("Title", "Buy oat milk");
		yield* alice.presses("Save");
		yield* alice.types("Title", "Buy oats");
		yield* alice.presses("Save");

		expect(yield* theServer.tracesOf("ui.submit")).toStrictEqual([["Notes.save"], ["Notes.save"]]);

		yield* alice.presses("Delete Buy oats");
		yield* alice.presses("Undo Buy oats");

		expect(yield* theServer.tracesOf("ui.action")).toStrictEqual([["Notes.remove"], ["Notes.restore"]]);
	},
);

browserTracesStory.it("what a person did right before they left the page still reaches the host", [], function* ({ endSpan, exported, hides }) {
	yield* endSpan("note saved");
	yield* hides();

	expect(yield* exported()).toStrictEqual({ keepalive: [true], spans: ["notes-web: note saved"] });
});

browserTracesStory.it(
	"a host without a trace route is asked once, and the page says in one warning what to turn on",
	[withoutTraceRoute],
	function* ({ endSpan, exports, flushes, minutesPass, warnings }) {
		yield* endSpan("note saved");
		yield* flushes();
		yield* minutesPass(2);
		yield* endSpan("note deleted");
		yield* flushes();

		yield* outcomes([
			["exports", () => exports(), 1],
			[
				"warnings",
				() => warnings(),
				["the host serves no browser trace route (enable browserTraces on the host); browser tracing is off for this page"],
			],
		]);
	},
);

browserTracesStory.it(
	"a host that refuses a page's traces for a while is asked again",
	[refusingTraceRoute],
	function* ({ endSpan, exports, flushes, minutesPass }) {
		for (const name of WORK) {
			yield* endSpan(name);
			yield* flushes();
			yield* minutesPass(2);
		}

		expect(yield* exports()).toBe(WORK.length);
	},
);
