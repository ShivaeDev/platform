import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { drawnBy } from "#test/notes/drawnBy.ts";
import { notesApp, onlyInReact } from "#test/notes/story.ts";
import { appHas, has, isAdmin, note, opens } from "#test/notes/traits.ts";

// The React app words the loss on its page. With Effect UI a page that somebody may no longer read is one they do not have.
const LOST =
	drawnBy === "react"
		? {
				screen: { heading: "Everybody's notes", says: "You may no longer see these notes." },
				total: "Something went wrong. Try again. Your notes are safe. Try again",
			}
		: { screen: { heading: "There is no page here", says: undefined }, total: undefined };
const notes = has("alice", note("Buy milk"), note("Call mum"));

notesApp.it(
	"what she adds, changes and deletes on her phone shows on the page she has open, which reads each change once",
	[appHas("notebooks in the menu"), notes, opens("alice", "/")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alicesPhone.adds("Pay rent");
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		yield* alicesPhone.deletes(2);

		yield* outcomes([
			["list", () => alice.list(), ["Buy oat milk in Home", "Pay rent in Home"]],
			["menu", () => alice.region("Notebooks"), "Home: 2"],
			["times the server read the list", () => theServer.timesAsked("list"), 4],
		]);
	},
);

onlyInReact(
	"a note that comes from her phone lights up in the open list for a moment, and the notes that were there do not",
	[notes, opens("alice", "/")],
	function* ({ alice, alicesPhone }) {
		expect(yield* alice.litUp()).toStrictEqual([]);

		yield* alicesPhone.adds("Pay rent");
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		expect(yield* alice.litUp()).toStrictEqual(["Pay rent in Home"]);

		yield* alice.waits("4 seconds");
		expect(yield* alice.litUp()).toStrictEqual([]);
	},
);

notesApp.it("a change made while the page opens is on it", [notes, opens("alice", "/account")], function* ({ alice, alicesPhone, theServer }) {
	yield* theServer.holdsNext("list", "after it is stored");
	yield* alice.follows("All notes");
	yield* alicesPhone.saves(1, { title: "Buy oat milk" });

	yield* theServer.letsGo("list");

	expect(yield* alice.list()).toStrictEqual(["Buy oat milk in Home", "Call mum in Home"]);
});

notesApp.it(
	"an admin who loses the right sees everybody's notes go at the next change, and has them back when she opens the page with it again",
	[notes, has("bob", note("Plan the party")), isAdmin("alice"), opens("alice", "/everything")],
	function* ({ alice, alicesPhone, theServer }) {
		expect(yield* alice.list()).toStrictEqual(["Buy milk", "Call mum", "Plan the party"]);

		yield* theServer.makesAdmin("alice", false);
		yield* alicesPhone.saves(1, { title: "Buy oat milk" });
		yield* alicesPhone.saves(1, { title: "Buy soy milk" });
		yield* outcomes([
			["list", () => alice.list(), []],
			["screen", () => alice.failureScreen(), LOST.screen],
			["times the server read them", () => theServer.timesAsked("everything"), 1],
			["total", () => alice.region("Total"), LOST.total],
		]);

		yield* theServer.makesAdmin("alice", true);
		yield* alice.follows("All notes");
		yield* alice.goesBack();
		expect(yield* alice.list()).toStrictEqual(["Buy soy milk", "Call mum", "Plan the party"]);
	},
);
