import { DateTime } from "effect";
import { Model } from "effect/schema";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { datedNotes, writtenAt } from "#test/datedNotes.ts";
import { BY_ID } from "#test/Generated.ts";

const MARCH = DateTime.makeUnsafe("2026-03-01T10:00:00Z");
const APRIL = DateTime.makeUnsafe("2026-04-02T12:30:00Z");
const MAY = DateTime.makeUnsafe("2026-05-03T08:15:00Z");

datedNotes.it("every way to write a new note fills in when it was created and updated", [], function* ({ clockAt, notes }) {
	yield* clockAt(APRIL);

	yield* notes.insert({ title: "Groceries" });
	yield* notes.insertMany([{ title: "Laundry" }, { title: "Rent" }]);
	yield* notes.upsert({ body: "stamps", title: "Post" }, { updateColumns: ["body"] });
	yield* notes.insert({ createdAt: Model.Override(MARCH), title: "Imported" });

	yield* outcomes([
		[
			"notes",
			() => notes.findMany({ orderBy: BY_ID }),
			[
				{ createdAt: APRIL, title: "Groceries", updatedAt: APRIL },
				{ createdAt: APRIL, title: "Laundry", updatedAt: APRIL },
				{ createdAt: APRIL, title: "Rent", updatedAt: APRIL },
				{ createdAt: APRIL, title: "Post", updatedAt: APRIL },
				{ createdAt: MARCH, title: "Imported", updatedAt: APRIL },
			],
		],
	]);
});

datedNotes.it(
	"an edited note keeps when it was created and gets a new update time",
	[writtenAt(MARCH, "Groceries", "Laundry", "Rent")],
	function* ({ clockAt, notes }) {
		yield* clockAt(APRIL);

		yield* notes.update({ ...(yield* notes.findById(1)), title: "Market" });
		yield* notes.upsert({ body: "whites", title: "Laundry" }, { updateColumns: ["body", "updatedAt"] });
		yield* notes.upsert({ body: "paid", title: "Rent" }, { updateColumns: ["body"] });

		yield* outcomes([
			[
				"notes",
				() => notes.findMany({ orderBy: BY_ID }),
				[
					{ createdAt: MARCH, title: "Market", updatedAt: APRIL },
					{ body: "whites", createdAt: MARCH, title: "Laundry", updatedAt: APRIL },
					{ body: "paid", createdAt: MARCH, title: "Rent", updatedAt: APRIL },
				],
			],
		]);
	},
);

datedNotes.it(
	"changing one column of a note gives it a new update time and leaves everything else alone",
	[writtenAt(MARCH, "Groceries", "Laundry", "Rent")],
	function* ({ clockAt, notes }) {
		yield* clockAt(APRIL);

		yield* notes.updateVoid({ id: 1, status: "done" }, { columns: ["status"] });
		yield* notes.update({ ...(yield* notes.findById(2)), title: "Whites" }, { columns: ["title"] });
		yield* notes.update({ id: 3, title: "Imported", updatedAt: MAY }, { columns: ["title", "updatedAt"] });

		yield* outcomes([
			[
				"notes",
				() => notes.findMany({ orderBy: BY_ID }),
				[
					{ createdAt: MARCH, status: "done", title: "Groceries", updatedAt: APRIL },
					{ createdAt: MARCH, status: "open", title: "Whites", updatedAt: APRIL },
					{ createdAt: MARCH, status: "open", title: "Imported", updatedAt: MAY },
				],
			],
		]);
	},
);
