import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesApp } from "#test/notes/story.ts";
import { appHas, has, note, opens } from "#test/notes/traits.ts";

const hasMilk = has("alice", note("Buy milk", "1 litre"));
const milkIsOpen = notesApp.traits(hasMilk, opens("alice", "/notes/1"));

notesApp.it("after she changed her password her next click opens the page", [hasMilk, opens("alice", "/")], function* ({ alice }) {
	yield* alice.changesThePassword();

	yield* alice.follows("Buy milk");
	yield* alice.reconnects();

	yield* outcomes([
		["address", () => alice.addressInFull(), "/notes/1"],
		["editor", () => alice.editor(), { status: "All changes saved", text: "1 litre", title: "Buy milk" }],
	]);
});

notesApp.it("a save after she changed her password keeps her words, and works when she presses it again", [milkIsOpen], function* ({ alice }) {
	yield* alice.changesThePassword();
	yield* alice.types("Title", "Buy oat milk");

	yield* alice.presses("Save");
	expect(yield* alice.editor()).toStrictEqual({ status: "Unsaved changes", text: "1 litre", title: "Buy oat milk" });

	yield* alice.reconnects();
	yield* alice.presses("Save");
	expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "1 litre", title: "Buy oat milk" });
});

notesApp.it(
	"a change she makes on her phone after she changed her password arrives on her open page",
	[milkIsOpen],
	function* ({ alice, alicesPhone }) {
		yield* alice.changesThePassword();

		yield* alicesPhone.saves(1, { text: "2 litres" });
		yield* alice.reconnects();
		yield* alice.waits("2 seconds");

		expect(yield* alice.editor()).toStrictEqual({ status: "All changes saved", text: "2 litres", title: "Buy milk" });
	},
);

notesApp.it(
	"a page that is told its session ended while the new password is on its way stays open and says that it changed",
	[appHas("note count in the menu"), hasMilk, opens("alice", "/account")],
	function* ({ alice, alicesPhone, theServer }) {
		yield* theServer.holdsNext("change-password", "after it is stored");
		yield* alice.presses("Change password");
		yield* theServer.hears("change-password");
		yield* alicesPhone.adds("Buy bread");

		yield* theServer.letsGo("change-password");
		yield* alice.reconnects();
		yield* alice.waits("2 seconds");

		yield* outcomes([
			["address", () => alice.addressInFull(), "/account"],
			["notices", () => alice.notices(), ["Password changed."]],
			["count", () => alice.region("Written"), "You wrote 2 notes"],
		]);
	},
);
