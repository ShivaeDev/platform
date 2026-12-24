import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { has, note, opens } from "#test/notes/traits.ts";

const notes = has("alice", note("Buy milk"), note("Call mum"));

notesApp.it(
	"a time on the page goes on by itself, and a button counts from the moment she pressed it",
	[notes, opens("alice", "/focus")],
	function* ({ alice }) {
		yield* alice.waits("3 seconds");
		expect(yield* alice.region("Focused for")).toBe("3 seconds");

		yield* alice.presses("Start again");
		yield* alice.waits("2 seconds");
		expect(yield* alice.region("Focused for")).toBe("2 seconds");
	},
);

notesApp.it("what she starts between two ticks of the page's time is not in the future", [notes, opens("alice", "/focus")], function* ({ alice }) {
	yield* alice.waits("1 second");
	yield* alice.waits("500 millis");
	yield* alice.presses("Start again");
	expect(yield* alice.region("Focused for")).toBe("0 seconds");
});

notesApp.it("the search asks once she stops typing", [notes, opens("alice", "/focus")], function* ({ alice, theServer }) {
	yield* alice.types("Find while typing", "m");
	yield* alice.waits("200 millis");
	yield* alice.types("Find while typing", "mum");
	yield* alice.waits("200 millis");
	expect(yield* alice.list()).toStrictEqual(["Buy milk", "Call mum"]);

	yield* alice.waits("100 millis");
	yield* outcomes([
		["found", () => alice.list(), ["Call mum"]],
		["times the server looked", () => theServer.timesAsked("find"), 2],
	]);
});

notesApp.it(
	"a button she has to hold does its work when she held it long enough, and not when she lets go, slips off or leaves the page",
	[notes, opens("alice", "/focus")],
	function* ({ alice }) {
		for (const how of ["pointerup", "pointerleave", "pointercancel"] as const) {
			yield* alice.holdsDown("Hold to delete Buy milk");
			yield* alice.waits("449 millis");
			yield* alice.letsGoOf("Hold to delete Buy milk", how);
			yield* alice.waits("1 second");
			expect(yield* alice.list()).toStrictEqual(["Buy milk", "Call mum"]);
		}

		yield* alice.holdsDown("Hold to delete Buy milk");
		yield* alice.follows("Your account");
		yield* alice.waits("1 second");
		yield* alice.goesBack();
		expect(yield* alice.list()).toStrictEqual(["Buy milk", "Call mum"]);

		yield* alice.holdsDown("Hold to delete Buy milk");
		yield* alice.waits("450 millis");
		expect(yield* alice.list()).toStrictEqual(["Call mum"]);
	},
);
