import { DateTime, Effect, Option } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { documents, draftSaved, pageOfBob } from "#test/documents.ts";
import { attempt } from "#test/outcome.ts";

const STALE = "failed with stale version conflict for 1 at version 0";
const MISSING = "failed with missing version conflict for 1 at version 2";

documents.it(
	"an edit or a delete from an old version is refused and the newer document stays",
	[draftSaved],
	function* ({ documents: { delete: remove, findById, update, updateVoid } }) {
		yield* update({ id: 1, name: "Published", version: 0 });

		yield* outcomes([
			["an edit from version 0", () => attempt(update({ id: 1, name: "Stale", version: 0 })), STALE],
			["an edit that returns nothing", () => attempt(updateVoid({ id: 1, name: "Stale", version: 0 })), STALE],
			["a delete at version 0", () => attempt(remove(1, 0)), STALE],
			["document", () => findById(1), { name: "Published", version: 1 }],
			["an edit from version 1", () => update({ id: 1, name: "Revised", version: 1 }), { version: 2 }],
			["a delete at version 2", () => remove(1, 2), undefined],
			["an edit after the delete", () => attempt(update({ id: 1, name: "Late", version: 2 })), MISSING],
			["a delete after the delete", () => attempt(remove(1, 2)), MISSING],
		]);
	},
);

const APRIL = DateTime.makeUnsafe("2026-04-02T12:30:00Z");
const MAY = DateTime.makeUnsafe("2026-05-03T08:15:00Z");

documents.it(
	"changing one column or the whole row of a document counts as an edit: it has a new version and update time, and an old version is refused",
	[draftSaved],
	function* ({ clockAt, documents: { findById, update } }) {
		yield* clockAt(APRIL);
		yield* outcomes([
			["an edit of the name", () => update({ id: 1, name: "Published", version: 0 }, { columns: ["name"] }), { version: 1 }],
			["another from version 0", () => attempt(update({ id: 1, name: "Stale", version: 0 }, { columns: ["name"] })), STALE],
			["document", () => findById(1), { name: "Published", updatedAt: APRIL, version: 1 }],
		]);

		yield* clockAt(MAY);
		yield* update({ ...(yield* findById(1)), name: "Revised" });
		yield* outcomes([["document", () => findById(1), { name: "Revised", updatedAt: MAY, version: 2 }]]);
	},
);

documents.it(
	"of two people who edit the same version at once, one saves and the other is told",
	[draftSaved],
	function* ({ documents: { findById, update } }) {
		const edits = ["Alice's", "Bob's"].map((title) => attempt(Effect.map(update({ id: 1, name: title, version: 0 }), (saved) => saved.name)));

		const endings = yield* Effect.all(edits, { concurrency: 2 });

		const { name } = yield* findById(1);
		expect(endings.toSorted()).toStrictEqual([name, STALE]);
	},
);

documents.it(
	"a stale edit and a stale delete are refused too where the version is a choice of numbers",
	[pageOfBob],
	function* ({ chosenPages: { delete: remove, findById, update } }) {
		const page = { id: 1, ownerId: 2 };
		yield* update({ ...page, name: "Published", version: 0 });

		yield* outcomes([
			["an edit from version 0", () => Effect.flip(update({ ...page, name: "Stale", version: 0 })), { reason: "stale" }],
			["a delete at version 0", () => Effect.flip(remove(page, 0)), { reason: "stale" }],
			["page", () => findById(page), { name: "Published", version: 1 }],
		]);
	},
);

const alice = { id: 1, ownerId: 1 };
const bob = { id: 1, ownerId: 2 };

documents.it("a person who sends another owner's row id reads and changes nothing", [pageOfBob], function* ({ pages }) {
	const missing = 'failed with missing version conflict for {"id":1,"ownerId":1} at version 0';
	const edit = { ...alice, name: "Alice's edit", version: 0 };

	yield* outcomes([
		["read", () => attempt(pages.findById(alice)), "failed with no such row"],
		["update", () => attempt(pages.update(edit)), missing],
		["updateVoid", () => attempt(pages.updateVoid(edit)), missing],
		["delete", () => attempt(pages.delete(alice, 0)), missing],
		["insertOrIgnore", () => pages.insertOrIgnore({ ...alice, name: "Alice's" }), Option.none()],
		["insertOrFind", () => attempt(pages.insertOrFind({ ...alice, name: "Alice's" })), "failed with no such row"],
		["Bob's row", () => pages.findById(bob), { name: "Draft", version: 0 }],
	]);
});

documents.it("a row that is sent twice is saved once, and the second time answers with the stored one", [], function* ({ pages }) {
	yield* outcomes([
		["first", () => pages.insertOrFind({ ...alice, name: "Draft" }), { inserted: true, row: { name: "Draft" } }],
		["again with another name", () => pages.insertOrFind({ ...alice, name: "Other" }), { inserted: false, row: { name: "Draft" } }],
	]);
});

documents.it("ids and versions stored through a codec are compared and returned as the model shows them", [], function* ({ doubledPages, pages }) {
	yield* outcomes([
		["a new page", () => pages.insert({ ...bob, name: "Draft" }), { ...bob, version: 0 }],
		["an edit of it", () => pages.update({ ...bob, name: "Draft", version: 0 }), { ...bob, version: 1 }],
		[
			"an edit from version 0",
			() => attempt(doubledPages.update({ ...bob, name: "Stale", version: 0 })),
			'failed with stale version conflict for {"id":1,"ownerId":2} at version 0',
		],
		["an edit from version 2", () => doubledPages.update({ ...bob, name: "Published", version: 2 }), { version: 4 }],
		["stored row", () => doubledPages.findById(bob), { name: "Published", version: 4 }],
	]);
});
