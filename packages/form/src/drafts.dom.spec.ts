import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { keepsDrafts, nextWriteIsSlow, nobodySignedIn, orders } from "#test/order/story.tsx";

orders.it(
	"a draft comes back after a reload, with the server's newer values in the fields she left alone, and discarding goes back to the server's",
	[keepsDrafts],
	function* ({ discards, fields, reloads, types, unsaved }) {
		yield* types("Name", "Grace");
		yield* types("Note", "Ring twice");

		yield* reloads({ boxes: { least: "10", most: "25" }, name: "Mary" });

		yield* outcomes([
			["fields", () => fields(), { "At most": "25", Name: "Grace", Note: "Ring twice" }],
			["unsaved", () => unsaved(), true],
		]);

		yield* discards();

		expect(yield* fields()).toMatchObject({ "At most": "25", Name: "Mary", Note: "" });
	},
);

orders.it("what she saved or discarded does not come back", [keepsDrafts], function* ({ discards, fields, reloads, saves, storedDraft, types }) {
	yield* types("Name", "Grace");
	expect(yield* storedDraft()).toContain("Grace");

	yield* discards();
	expect(yield* storedDraft()).toBeUndefined();

	yield* types("Name", "Mary");
	yield* saves();
	expect(yield* storedDraft()).toBeUndefined();

	yield* reloads({ name: "Someone newer" });

	expect(yield* fields()).toMatchObject({ Name: "Someone newer" });
});

orders.it(
	"what she types while a save is on its way comes back after a reload, and what was saved gives way to the server's newer value",
	[keepsDrafts],
	function* ({ fields, reloads, savesAndWaits, serverAnswers, serverSends, types }) {
		yield* types("Name", "Grace");
		yield* savesAndWaits();
		yield* serverSends({ name: "Mary" });
		yield* types("Note", "Ring twice");
		yield* serverAnswers();

		yield* reloads({ name: "Grace Hopper" });

		expect(yield* fields()).toMatchObject({ Name: "Grace Hopper", Note: "Ring twice" });
	},
);

orders.it("the draft of another person is not shown and is removed", [keepsDrafts], function* ({ fields, reloads, signsInAs, storedDraft, types }) {
	yield* types("Name", "Grace");
	expect(yield* storedDraft()).toContain("Grace");

	yield* signsInAs("bob");
	yield* reloads();

	yield* outcomes([
		["fields", () => fields(), { Name: "Ada" }],
		["stored draft", () => storedDraft(), undefined],
	]);
});

orders.it(
	"what she types in a second form for the same order shows in this one, except in a field she has typed in here",
	[keepsDrafts],
	function* ({ fields, types, typesInAnotherForm }) {
		yield* typesInAnotherForm("ada", "Mary", "another order");
		expect(yield* fields()).toMatchObject({ Name: "Ada" });

		yield* typesInAnotherForm("ada", "Grace");
		expect(yield* fields()).toMatchObject({ Name: "Grace" });

		yield* types("Name", "Grace Hopper");
		yield* typesInAnotherForm("ada", "Linus");
		expect(yield* fields()).toMatchObject({ Name: "Grace Hopper" });
	},
);

orders.it(
	"the server's newer values do not take away what she has since typed in another window",
	[keepsDrafts],
	function* ({ serverSends, storedDraft, types, typesInAnotherWindow }) {
		yield* types("Note", "Ring twice");
		yield* typesInAnotherWindow("Grace");

		yield* serverSends({ name: "Mary" });

		expect(yield* storedDraft()).toContain("Grace");
	},
);

orders.it(
	"once she has signed out her draft is gone, nothing she types is stored, and her open form leaves the next person's draft alone",
	[keepsDrafts],
	function* ({ fields, signsOut, storedDraft, types, typesInAnotherForm }) {
		yield* types("Name", "Grace");
		expect(yield* storedDraft()).toContain("Grace");

		yield* signsOut();
		expect(yield* storedDraft()).toBeUndefined();

		yield* types("Name", "Mary");
		expect(yield* storedDraft()).toBeUndefined();

		yield* typesInAnotherForm("bob", "Bob");

		yield* outcomes([
			["stored draft", () => storedDraft(), expect.stringContaining("Bob")],
			["fields", () => fields(), { Name: "Mary" }],
		]);
	},
);

orders.it(
	"signing out removes a draft of an earlier page load, also when no form has read it since",
	[keepsDrafts],
	function* ({ opensAnotherPage, signsOut, storedDraft, types }) {
		yield* types("Name", "Grace");
		yield* opensAnotherPage();
		expect(yield* storedDraft()).toContain("Grace");

		yield* signsOut();

		expect(yield* storedDraft()).toBeUndefined();
	},
);

orders.it(
	"a draft older than seven days goes with the next page load, whether or not its form opens again",
	[keepsDrafts],
	function* ({ opensAnotherPage, storedDraft, types, waits }) {
		yield* types("Name", "Grace");
		yield* waits("6 days");
		yield* opensAnotherPage();
		expect(yield* storedDraft()).toContain("Grace");

		yield* waits("2 days");
		yield* opensAnotherPage();

		expect(yield* storedDraft()).toBeUndefined();
	},
);

orders.it(
	"signing out while the storage still works on a write leaves nothing behind",
	[keepsDrafts, nextWriteIsSlow],
	function* ({ signsOut, storageCatchesUp, storedDraft, types }) {
		yield* types("Name", "Grace");
		yield* signsOut();

		yield* storageCatchesUp(1);

		expect(yield* storedDraft()).toBeUndefined();
	},
);

orders.it("a form that is used while nobody is signed in stores nothing", [keepsDrafts, nobodySignedIn], function* ({ fields, storedDraft, types }) {
	yield* types("Name", "Grace");

	yield* outcomes([
		["fields", () => fields(), { Name: "Grace" }],
		["stored draft", () => storedDraft(), undefined],
	]);
});

orders.it(
	"signing out leaves alone what the next person has typed since she closed her form",
	[keepsDrafts],
	function* ({ closes, signsOut, storedDraft, types, typesInAnotherForm }) {
		yield* types("Name", "Grace");
		yield* closes();
		yield* typesInAnotherForm("bob", "Bob");
		expect(yield* storedDraft()).toMatch(/Grace[\s\S]*Bob/u);

		yield* signsOut();

		yield* outcomes([
			["the next person's draft", () => storedDraft(), expect.stringContaining("Bob")],
			["hers", () => storedDraft(), expect.not.stringContaining("Grace")],
		]);
	},
);

orders.it(
	"a draft that is too old or damaged goes, and the form still works",
	[keepsDrafts],
	function* ({ fields, reloads, spoilsTheDraft, storedDraft, types, waits }) {
		yield* types("Name", "Grace");
		expect(yield* storedDraft()).toContain("Grace");

		yield* waits("6 days");
		yield* reloads();
		expect(yield* fields()).toMatchObject({ Name: "Grace" });

		yield* waits("2 days");
		yield* reloads();
		yield* outcomes([
			["fields", () => fields(), { Name: "Ada" }],
			["stored draft", () => storedDraft(), undefined],
		]);

		yield* types("Name", "Grace");
		yield* spoilsTheDraft();
		yield* reloads();
		yield* outcomes([
			["fields", () => fields(), { Name: "Ada" }],
			["stored draft", () => storedDraft(), undefined],
		]);
	},
);

orders.it(
	"a storage that takes longer over one write than over the next ends up with what was typed last",
	[keepsDrafts, nextWriteIsSlow],
	function* ({ storageCatchesUp, storedDraft, types }) {
		yield* types("Name", "Grace");
		yield* types("Name", "Grace Hopper");

		yield* storageCatchesUp(2);

		expect(yield* storedDraft()).toContain("Grace Hopper");
	},
);

orders.it(
	"a form that keeps drafts shows what she saved, also when someone else's change arrived before the answer",
	[keepsDrafts],
	function* ({ fields, savesAndWaits, serverAnswers, serverSends, types }) {
		yield* types("Name", "Grace");
		yield* savesAndWaits();
		yield* serverSends({ name: "Mary" });

		yield* serverAnswers();

		expect(yield* fields()).toMatchObject({ Name: "Grace" });
	},
);

orders.it(
	"a picked photo and a text too long to keep are gone after a reload, and everything else she typed is there",
	[keepsDrafts],
	function* ({ fields, photo, picksPhoto, reloads, storedDraft, types }) {
		yield* picksPhoto("bike.jpg");
		expect(yield* storedDraft()).toBeUndefined();

		yield* types("Name", "Grace");
		yield* types("Note", "word ".repeat(60_000));
		yield* types("At most", "25");
		yield* outcomes([
			["photo", () => photo(), "bike.jpg"],
			["fields", () => fields(), { "At most": "25", Name: "Grace" }],
		]);

		yield* reloads({ boxes: { least: "10", most: "20" } });

		yield* outcomes([
			["photo", () => photo(), undefined],
			["fields", () => fields(), { "At most": "25", Name: "Grace", Note: "" }],
		]);
	},
);
