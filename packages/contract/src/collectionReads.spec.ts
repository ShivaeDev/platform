import { expect } from "vitest";
import { adminPage, collectionStory } from "#test/collectionStory.ts";

collectionStory.it(
	"an admin's collection query refreshes for generated-id inserts in two tenants",
	[adminPage],
	function* ({ insert, shown, untilRefreshed }) {
		expect(yield* shown()).toStrictEqual([]);

		yield* insert("tenant one", "One");
		yield* untilRefreshed();

		expect(yield* shown()).toStrictEqual(["tenant one: One"]);

		yield* insert("tenant two", "Two");
		yield* untilRefreshed();

		expect(yield* shown()).toStrictEqual(["tenant one: One", "tenant two: Two"]);
	},
);

collectionStory.it(
	"an admin's collection query refreshes for updates and deletes",
	[adminPage],
	function* ({ delete: remove, insert, shown, untilRefreshed, update }) {
		const workspace = yield* insert("tenant one", "One");
		yield* untilRefreshed();
		expect(yield* shown()).toStrictEqual(["tenant one: One"]);

		yield* update(workspace.id, "tenant two", "Renamed");
		yield* untilRefreshed();

		expect(yield* shown()).toStrictEqual(["tenant two: Renamed"]);

		yield* remove(workspace.id);
		yield* untilRefreshed();

		expect(yield* shown()).toStrictEqual([]);
	},
);

collectionStory.it(
	"an admin's collection query refreshes for inserted and conflicting upserts",
	[adminPage],
	function* ({ shown, untilRefreshed, upsert }) {
		expect(yield* shown()).toStrictEqual([]);

		yield* upsert("tenant one", "One");
		yield* untilRefreshed();

		expect(yield* shown()).toStrictEqual(["tenant one: One"]);

		yield* upsert("tenant two", "One");
		yield* untilRefreshed();

		expect(yield* shown()).toStrictEqual(["tenant two: One"]);
	},
);

collectionStory.it(
	"an admin's collection query refreshes for bulk inserts and bulk upserts across tenants",
	[adminPage],
	function* ({ insertMany, shown, untilRefreshed, upsertMany }) {
		expect(yield* shown()).toStrictEqual([]);

		yield* insertMany([
			{ tenant: "tenant one", title: "One" },
			{ tenant: "tenant two", title: "Two" },
		]);
		yield* untilRefreshed();

		expect(yield* shown()).toStrictEqual(["tenant one: One", "tenant two: Two"]);

		yield* upsertMany([
			{ tenant: "tenant two", title: "One" },
			{ tenant: "tenant one", title: "Two" },
		]);
		yield* untilRefreshed();

		expect(yield* shown()).toStrictEqual(["tenant two: One", "tenant one: Two"]);
	},
);
