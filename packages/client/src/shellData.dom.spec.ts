import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, note, opens } from "#test/notes/traits.ts";

const menuCounts = notesApp.traits(appHas("notebooks in the menu"), has("alice", note("Buy milk")));

notesApp.it(
	"two parts of the app that show the same notes share one read of them",
	[menuCounts, opens("alice", "/")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* alicesPhone.adds("Pay rent");

		yield* outcomes([
			["menu", () => alice.region("Notebooks"), "Home: 2"],
			["page", () => alice.list(), ["Buy milk in Home", "Pay rent in Home"]],
			["times the server read them", () => theServer.timesAsked("list"), 2],
		]);
	},
);

notesApp.it("an address nobody knows keeps the menu with its data", [menuCounts, opens("alice", "/nowhere")], function* ({ alice }) {
	yield* outcomes([
		["menu", () => alice.region("Notebooks"), "Home: 1"],
		["page", () => alice.page(), "There is no page here"],
	]);
});
