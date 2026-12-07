import { Effect } from "effect";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { noteStored, stampedNotes } from "#test/stampedNotes.ts";

const MARCH = "2026-03-01T10:00:00.000Z";
const APRIL = "2026-04-02T12:30:00.000Z";

stampedNotes.it(
	"an insert without its generated dates stores createdAt and updatedAt at the clock's time",
	[],
	function* ({ clockAt, insertNote, note }) {
		yield* clockAt(MARCH);
		const returned = yield* insertNote("Groceries");

		yield* outcomes([
			["returned note", () => Effect.succeed(returned), { createdAt: MARCH, title: "Groceries", updatedAt: MARCH }],
			["stored note", () => note(1), { createdAt: MARCH, title: "Groceries", updatedAt: MARCH }],
		]);
	},
);

stampedNotes.it("insertMany stamps every row with the clock's time", [], function* ({ clockAt, insertNotes }) {
	yield* clockAt(MARCH);
	const returned = yield* insertNotes("Groceries", "Laundry");

	yield* outcomes([
		[
			"returned notes",
			() => Effect.succeed(returned),
			[
				{ createdAt: MARCH, title: "Groceries", updatedAt: MARCH },
				{ createdAt: MARCH, title: "Laundry", updatedAt: MARCH },
			],
		],
	]);
});

stampedNotes.it("an insert keeps a createdAt the caller overrides", [], function* ({ clockAt, insertNoteCreatedAt }) {
	yield* clockAt(APRIL);
	const returned = yield* insertNoteCreatedAt("Groceries", MARCH);

	yield* outcomes([["returned note", () => Effect.succeed(returned), { createdAt: MARCH, title: "Groceries", updatedAt: APRIL }]]);
});

stampedNotes.it(
	"an update without updatedAt sets it to the clock's time and keeps createdAt",
	[noteStored("Groceries", MARCH)],
	function* ({ clockAt, note, retitle }) {
		yield* clockAt(APRIL);
		const returned = yield* retitle(1, "Market");

		yield* outcomes([
			["returned note", () => Effect.succeed(returned), { createdAt: MARCH, title: "Market", updatedAt: APRIL }],
			["stored note", () => note(1), { createdAt: MARCH, title: "Market", updatedAt: APRIL }],
		]);
	},
);

stampedNotes.it(
	"an upsert that inserts without its generated dates stores createdAt and updatedAt at the clock's time",
	[],
	function* ({ clockAt, note, upsertNote }) {
		yield* clockAt(MARCH);
		const returned = yield* upsertNote("Groceries", "milk", ["body", "updatedAt"]);

		yield* outcomes([
			["returned upsert", () => Effect.succeed(returned), { body: "milk", createdAt: MARCH, inserted: true, title: "Groceries", updatedAt: MARCH }],
			["stored note", () => note(1), { body: "milk", createdAt: MARCH, title: "Groceries", updatedAt: MARCH }],
		]);
	},
);

stampedNotes.it(
	"an upsert whose conflict update lists updatedAt sets it to the clock's time and keeps createdAt",
	[noteStored("Groceries", MARCH)],
	function* ({ clockAt, note, upsertNote }) {
		yield* clockAt(APRIL);
		const returned = yield* upsertNote("Groceries", "milk", ["body", "updatedAt"]);

		yield* outcomes([
			["returned upsert", () => Effect.succeed(returned), { body: "milk", createdAt: MARCH, inserted: false, title: "Groceries", updatedAt: APRIL }],
			["stored note", () => note(1), { body: "milk", createdAt: MARCH, title: "Groceries", updatedAt: APRIL }],
		]);
	},
);

stampedNotes.it(
	"an upsert whose conflict update leaves out updatedAt keeps the stored updatedAt and createdAt",
	[noteStored("Groceries", MARCH)],
	function* ({ clockAt, note, upsertNote }) {
		yield* clockAt(APRIL);
		const returned = yield* upsertNote("Groceries", "milk", ["body"]);

		yield* outcomes([
			["returned upsert", () => Effect.succeed(returned), { body: "milk", createdAt: MARCH, inserted: false, title: "Groceries", updatedAt: MARCH }],
			["stored note", () => note(1), { body: "milk", createdAt: MARCH, title: "Groceries", updatedAt: MARCH }],
		]);
	},
);
