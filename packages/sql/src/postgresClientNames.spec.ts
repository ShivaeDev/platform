import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { customNames, nativeSnakeCaseJson, ownTransformsJson, preservedNames, snakeCaseJson, snakeCaseNames } from "#test/clientNameKits.ts";

const noon = new Date("2026-10-01T12:00:00.000Z");
const later = new Date("2026-10-01T13:00:00.000Z");

snakeCaseNames.it(
	"a camelCase field lives in a snake_case column for every kind of statement",
	[],
	function* ({ findByCreatedAt, insertRow, rawCreatedAtStream, rawCreatedAtWhere, storedCreatedAt, syncWhenNewer }) {
		yield* outcomes([
			["an insert", () => insertRow(noon), { createdAt: noon, id: 1 }],
			["stored", () => storedCreatedAt(), [{ "created_at": noon }]],
			["a filtered and ordered read", () => findByCreatedAt(noon), [{ createdAt: noon }]],
			["raw SQL", () => rawCreatedAtWhere(noon), [{ createdAt: noon }]],
			["a raw stream", () => rawCreatedAtStream(), [{ createdAt: noon }]],
			["a sync with the same time", () => syncWhenNewer(noon), "unchanged"],
			["a sync with a later time", () => syncWhenNewer(later), "updated 13:00"],
			["stored after it", () => storedCreatedAt(), [{ "created_at": later }]],
		]);
	},
);

for (const kit of [customNames, preservedNames]) {
	kit.it("an application's own name rules win over snake_case", [], function* ({ insertRow, rawCreatedAtWithRowId }) {
		yield* insertRow(noon);

		yield* outcomes([["the column keeps its name", () => rawCreatedAtWithRowId(), [{ createdAt: noon, "row_id": 1 }]]]);
	});
}

const cooked = { "item:cooked_fish": 1, "raw_fish": 2 };

for (const kit of [nativeSnakeCaseJson, ownTransformsJson, snakeCaseJson]) {
	kit.it("names inside stored JSON are never changed", [], function* ({ insertCounts, insertJsonFragment, readCounts, storedCounts }) {
		yield* insertCounts(cooked);
		yield* insertJsonFragment(cooked);

		yield* outcomes([
			["read back", () => readCounts(), cooked],
			["stored by the repository and by raw SQL", () => storedCounts(), [cooked, cooked]],
		]);
	});
}
