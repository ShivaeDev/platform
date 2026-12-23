import { expect } from "vitest";
import { browserTracesStory } from "#test/browser-traces/story.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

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
