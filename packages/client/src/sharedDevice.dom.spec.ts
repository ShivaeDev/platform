import { expect } from "vitest";
import { db } from "#test/uses/db.ts";
import { opens, uses } from "#test/uses/story.ts";

uses.it(
	"nothing of Ada's is there for Bob, and what she sent last does not reach him",
	[opens("/shopping")],
	function* ({ ada, theDevice, theServer }) {
		yield* ada.presses("Remove Rice");
		expect(yield* ada.sees()).toContain("Removed.");
		yield* theServer.holds("shopping.remove");
		yield* ada.pressesOnly("Remove Milk");
		expect(yield* ada.sees()).not.toContain("Milk");
		yield* theDevice.holds("Bob");
		expect(yield* ada.finds("Milk", "Removed.")).toStrictEqual(["Milk"]);
		yield* theServer.letsGo("shopping.remove");
		expect(yield* ada.sees()).not.toContain("Removed.");
	},
);

uses.it("what Ada chose and typed is gone for Bob", [opens("/content/sword")], function* ({ ada, theDevice }) {
	yield* ada.presses("No active changeset");
	yield* ada.presses("Spring", "menuitem");
	expect(yield* ada.sees()).toContain("Spring");
	yield* theDevice.holds("Bob");
	expect(yield* ada.sees()).toContain("No active changeset");
});

uses.it("what a visitor sent is not on its way for the next one", [], function* ({ ada, theDevice, theServer }) {
	yield* ada.opensOnly("/hello");
	yield* theDevice.holds(null);
	yield* theServer.holds("hello.guests");
	yield* ada.pressesOnly("Join");
	yield* ada.looksAgain();
	expect(yield* ada.sees()).toContain("Joining…");
	yield* theDevice.leaves("Ada");
	yield* theServer.letsGo("hello.guests");
	yield* theDevice.holds(null);
	expect(yield* ada.finds("Join", "Joining…")).toStrictEqual(["Join"]);
});

uses.it("the next person at this browser sees nothing of hers", [opens("/chats")], function* ({ ada, theServer }) {
	yield* ada.presses("Show older chats");
	yield* ada.follows("Elsewhere");
	yield* ada.becomes(null);
	expect(yield* ada.at()).toContain("/sign-in");
	db.chats = Array.from({ length: 45 }, (_, at) => ({ id: `b-${at}`, title: `Bobs ${at}` }));
	yield* ada.becomes("Bob");
	yield* theServer.holds("assistant.conversations");
	yield* ada.leansBack();
	yield* ada.looks();
	yield* theServer.letsGo("assistant.conversations");
	yield* theServer.holds("assistant.conversations");
	yield* ada.looksAgain();
	expect(yield* ada.sees()).not.toContain("Chat 1");
	yield* theServer.letsGo("assistant.conversations");
	expect(yield* ada.sees()).toContain("Bobs 19");
});

uses.it("what somebody read is not left in the history of the browser", [opens("/messages")], function* ({ ada }) {
	yield* ada.presses("Show earlier messages");
	yield* ada.follows("Elsewhere");
	yield* ada.leansBack();
	yield* ada.settles();
	expect(JSON.stringify(window.history.state)).not.toContain("Slept well");
});
