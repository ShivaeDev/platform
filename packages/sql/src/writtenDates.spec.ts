import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { notesStored, stampedNotes } from "#test/stampedNotes.ts";

const MARCH = "2026-03-01T10:00:00.000Z";
const APRIL = "2026-04-02T12:30:00.000Z";
const MAY = "2026-05-03T08:15:00.000Z";

stampedNotes.it(
	"every way to write a new note fills in when it was created and updated",
	[],
	function* ({ clockAt, insertNote, insertNoteCreatedAt, insertNotes, notes, upsertNote }) {
		yield* clockAt(APRIL);

		yield* insertNote("Groceries");
		yield* insertNotes("Laundry", "Rent");
		yield* upsertNote("Post", "stamps", ["body"]);
		yield* insertNoteCreatedAt("Imported", MARCH);

		yield* outcomes([
			[
				"notes",
				() => notes(),
				[
					{ createdAt: APRIL, title: "Groceries", updatedAt: APRIL },
					{ createdAt: APRIL, title: "Laundry", updatedAt: APRIL },
					{ createdAt: APRIL, title: "Rent", updatedAt: APRIL },
					{ createdAt: APRIL, title: "Post", updatedAt: APRIL },
					{ createdAt: MARCH, title: "Imported", updatedAt: APRIL },
				],
			],
		]);
	},
);

stampedNotes.it(
	"an edited note keeps when it was created and gets a new update time",
	[notesStored(MARCH, "Groceries", "Laundry", "Rent")],
	function* ({ clockAt, notes, retitle, upsertNote }) {
		yield* clockAt(APRIL);

		yield* retitle(1, "Market");
		yield* upsertNote("Laundry", "whites", ["body", "updatedAt"]);
		yield* upsertNote("Rent", "paid", ["body"]);

		yield* outcomes([
			[
				"notes",
				() => notes(),
				[
					{ createdAt: MARCH, title: "Market", updatedAt: APRIL },
					{ body: "whites", createdAt: MARCH, title: "Laundry", updatedAt: APRIL },
					{ body: "paid", createdAt: MARCH, title: "Rent", updatedAt: APRIL },
				],
			],
		]);
	},
);

stampedNotes.it(
	"changing one column of a note gives it a new update time and leaves everything else alone",
	[notesStored(MARCH, "Groceries", "Laundry", "Rent")],
	function* ({ clockAt, finish, notes, retitleOnly, retitleUpdatedAt }) {
		yield* clockAt(APRIL);

		yield* finish(1);
		yield* retitleOnly(2, "Whites");
		yield* retitleUpdatedAt(3, "Imported", MAY);

		yield* outcomes([
			[
				"notes",
				() => notes(),
				[
					{ createdAt: MARCH, status: "done", title: "Groceries", updatedAt: APRIL },
					{ createdAt: MARCH, status: "open", title: "Whites", updatedAt: APRIL },
					{ createdAt: MARCH, status: "open", title: "Imported", updatedAt: MAY },
				],
			],
		]);
	},
);
