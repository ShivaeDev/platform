import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { heldNotesList, listedNote, notesRoute, screens } from "#modules/notes/test-support/screens.ts";

screens.it("the notes route and its screen share one list read", [notesRoute()], function* ({ listReads, settle }) {
	yield* settle();

	expect(yield* listReads()).toBe("one list read");
});

screens.it(
	"the notes screen shows loading until the first list arrives",
	[heldNotesList(), notesRoute()],
	function* ({ addNoteForm, releaseNotesList, settle, shownNotes }) {
		expect(yield* shownNotes()).toStrictEqual(["loading"]);

		yield* releaseNotesList();
		yield* settle();

		yield* outcomes([
			["notes", shownNotes, ["no notes yet"]],
			["add-note form", addNoteForm, "shown"],
		]);
	},
);

for (const title of ["", "   "]) {
	screens.it(
		`a ${title === "" ? "blank" : "whitespace-only"} title asks for a title without saving or reading the list again`,
		[notesRoute()],
		function* ({ alert, enterControl, listReads, settle, shownNotes, submitControl }) {
			yield* enterControl({ label: "New note" }, title);

			yield* submitControl();
			yield* settle();

			yield* outcomes([
				["alert", alert, "Enter a title"],
				["notes", shownNotes, ["no notes yet"]],
				["list reads", listReads, "one list read"],
			]);
		},
	);
}

screens.it(
	"adding a note lists it, clears the field and reads the list again",
	[notesRoute()],
	function* ({ alert, controlValue, enterControl, listReads, settle, shownNotes, submitNewNote }) {
		yield* settle();
		expect(yield* shownNotes()).toStrictEqual(["no notes yet"]);
		yield* enterControl({ label: "New note" }, "First note");

		yield* submitNewNote();
		yield* settle();

		yield* outcomes([
			["notes", shownNotes, ["First note"]],
			["draft", () => controlValue({ label: "New note" }), ""],
			["alert", alert, "no alert"],
			["list reads", listReads, "2 list reads"],
		]);
	},
);

for (const [count, shown] of [
	[2, "2 words"],
	[1, "1 word"],
] as const) {
	screens.it(
		`a live hint for a finished count of ${count} shows "${shown}" beside the note`,
		[listedNote(), notesRoute()],
		function* ({ finishWordCount, sync, wordCounts }) {
			expect(yield* wordCounts()).toStrictEqual(["First note: Counting words…"]);

			yield* finishWordCount(count);
			yield* sync();

			expect(yield* wordCounts()).toStrictEqual([`First note: ${shown}`]);
		},
	);
}

for (const { given, trigger, shown } of [
	{ given: [notesRoute()], shown: ["no notes yet"], trigger: "Refresh" },
	{ given: [listedNote(), notesRoute()], shown: ["First note"], trigger: "Refresh" },
	{ given: [listedNote(), notesRoute()], shown: ["First note"], trigger: "live hint" },
] as const) {
	screens.it(
		`while a ${trigger} reloads the list, the screen keeps showing ${shown.join(", ")} with Refresh ${trigger === "Refresh" ? "disabled" : "enabled"}`,
		given,
		function* ({ clickControl, holdNotesList, refreshButton, settle, shownNotes, startWordCount, waitForList }) {
			yield* settle();
			expect(yield* shownNotes()).toStrictEqual(shown);
			yield* holdNotesList();

			if (trigger === "Refresh") {
				yield* clickControl({ name: "Refresh", role: "button" });
			} else {
				yield* startWordCount(2);
			}
			yield* waitForList();

			yield* outcomes([
				["notes", shownNotes, shown],
				["Refresh", refreshButton, trigger === "Refresh" ? "disabled" : "enabled"],
			]);
		},
	);
}

screens.it(
	"Refresh is enabled again once the reloaded list arrives",
	[notesRoute()],
	function* ({ clickControl, holdNotesList, refreshButton, releaseNotesList, settle, waitForList }) {
		yield* settle();
		yield* holdNotesList();
		yield* clickControl({ name: "Refresh", role: "button" });
		yield* waitForList();
		expect(yield* refreshButton()).toBe("disabled");

		yield* releaseNotesList();
		yield* settle();

		expect(yield* refreshButton()).toBe("enabled");
	},
);
