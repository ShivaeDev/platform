import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { documentSaved, ownedRowSaved, versions } from "#test/versions.ts";

versions.it(
	"an edit or a delete from an old version is refused and the newer document stays",
	[documentSaved("Draft", ["Published"])],
	function* ({ deleteDocument, document, renameDocument }) {
		const stale = "failed with a stale version conflict for 1 at version 0";
		yield* outcomes([
			["an edit from version 0", () => renameDocument(0, "Stale"), stale],
			["an edit that returns nothing", () => renameDocument(0, "Stale", "updateVoid"), stale],
			["a delete at version 0", () => deleteDocument(0), stale],
			["document", () => document(), { lockVersion: 1, name: "Published" }],
			["an edit from version 1", () => renameDocument(1, "Revised"), "saved at version 2"],
			["a delete at version 2", () => deleteDocument(2), "succeeded"],
			["an edit after the delete", () => renameDocument(2, "Late"), "failed with a missing version conflict for 1 at version 2"],
			["a delete after the delete", () => deleteDocument(2), "failed with a missing version conflict for 1 at version 2"],
		]);
	},
);

versions.it(
	"changing one column or the whole row of a document counts as an edit: it has a new version and update time, and an old version is refused",
	[documentSaved("Draft")],
	function* ({ clockAt, document, documentUpdatedAt, renameDocumentAsRead, renameDocumentOnly }) {
		yield* clockAt("2026-04-02T12:30:00.000Z");

		yield* outcomes([
			["an edit from version 0", () => renameDocumentOnly(0, "Published"), "saved at version 1"],
			["another from version 0", () => renameDocumentOnly(0, "Stale"), "failed with a stale version conflict for 1 at version 0"],
			["document", () => document(), { lockVersion: 1, name: "Published" }],
			["updated at", () => documentUpdatedAt(), "2026-04-02T12:30:00.000Z"],
		]);

		yield* clockAt("2026-05-03T08:15:00.000Z");

		yield* outcomes([
			["an edit of the whole row", () => renameDocumentAsRead("Revised"), "saved at version 2"],
			["updated at", () => documentUpdatedAt(), "2026-05-03T08:15:00.000Z"],
		]);
	},
);

versions.it(
	"of two people who edit the same version at once, one saves and the other is told",
	[documentSaved("Draft")],
	function* ({ raceEndings, storedDocumentWriter, writersRace }) {
		yield* writersRace();

		yield* outcomes([
			["endings", () => raceEndings(), ["failed with a stale version conflict for 1 at version 0", "saved at version 1"]],
			["stored document", () => storedDocumentWriter(), "the winning writer"],
		]);
	},
);

const ownerA = { id: 1, ownerId: 1 };
const ownerB = { id: 1, ownerId: 2 };

versions.it(
	"a person who sends another owner's row id reads and changes nothing",
	[ownedRowSaved(ownerB, "B's draft")],
	function* ({ deleteOwned, insertOwnedOrFind, insertOwnedOrIgnore, ownedRow, renameOwned }) {
		const missing = 'failed with a missing version conflict for {"id":1,"ownerId":1} at version 0';
		yield* outcomes([
			["read", () => ownedRow(ownerA), "no such row"],
			["update", () => renameOwned(ownerA, 0, "A's edit"), missing],
			["updateVoid", () => renameOwned(ownerA, 0, "A's edit", "updateVoid"), missing],
			["delete", () => deleteOwned(ownerA, 0), missing],
			["insertOrIgnore", () => insertOwnedOrIgnore(ownerA, "A's replacement"), "ignored"],
			["insertOrFind", () => insertOwnedOrFind(ownerA, "A's replacement"), "no such row"],
			["owner B's row", () => ownedRow(ownerB), { lockVersion: 0, name: "B's draft" }],
		]);
	},
);

versions.it("a row that is sent twice is saved once, and the second time answers with the stored one", [], function* ({ insertOwnedOrFind }) {
	yield* outcomes([
		["first", () => insertOwnedOrFind(ownerA, "Draft"), "inserted Draft"],
		["again with another name", () => insertOwnedOrFind(ownerA, "Other"), "found Draft"],
	]);
});

versions.it(
	"a version stored through a codec is compared and returned as the model shows it",
	[ownedRowSaved(ownerB, "Draft", 1)],
	function* ({ codedRow, renameCoded }) {
		yield* outcomes([
			["an edit from version 0", () => renameCoded(ownerB, 0, "Stale"), 'failed with a stale version conflict for {"id":1,"ownerId":2} at version 0'],
			["an edit from version 2", () => renameCoded(ownerB, 2, "Published"), "saved at version 4"],
			["stored row", () => codedRow(ownerB), { lockVersion: 4, name: "Published" }],
		]);
	},
);
