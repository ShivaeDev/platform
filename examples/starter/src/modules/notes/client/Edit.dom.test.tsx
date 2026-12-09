import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { editingNote, noteRevisedElsewhere, screens } from "#modules/notes/test-support/screens.ts";

const CONFLICT = "This was changed or deleted since you loaded it. Refresh and try again.";

screens.it("opening a note reads it once for both the route and the editor", [editingNote()], function* ({ noteReads }) {
	expect(yield* noteReads()).toBe("one note read");
});

screens.it(
	"a live revision refreshes the cached note but keeps alice's unsaved draft",
	[editingNote()],
	function* ({ cachedTitle, controlValue, enterControl, reviseNote, saveState, sync }) {
		yield* enterControl({ label: "Title" }, "Keep my draft");
		expect(yield* cachedTitle()).toBe("First note");

		yield* reviseNote("Changed elsewhere");
		yield* sync();

		yield* outcomes([
			["cached title", cachedTitle, "Changed elsewhere"],
			["draft", () => controlValue({ label: "Title" }), "Keep my draft"],
			["save state", saveState, "Unsaved changes"],
		]);
	},
);

screens.it(
	"saving over a newer version shows the conflict and keeps the draft",
	[editingNote(), noteRevisedElsewhere("Saved elsewhere")],
	function* ({ alert, clickControl, controlValue, enterControl, settle }) {
		yield* enterControl({ label: "Title" }, "  My draft  ");

		yield* clickControl({ name: "Save note", role: "button" });
		yield* settle();

		yield* outcomes([
			["alert", alert, CONFLICT],
			["draft", () => controlValue({ label: "Title" }), "  My draft  "],
		]);
	},
);

screens.it(
	"after a conflict, Refresh keeps the draft and the next save stores it trimmed and clears the conflict notice",
	[editingNote(), noteRevisedElsewhere("Saved elsewhere")],
	function* ({ alert, clickControl, controlValue, enterControl, saveState, settle, settleQuery }) {
		yield* enterControl({ label: "Title" }, "  My draft  ");
		yield* clickControl({ name: "Save note", role: "button" });
		yield* settle();
		yield* clickControl({ name: "Refresh", role: "button" });
		yield* settleQuery();
		expect(yield* alert()).toBe(CONFLICT);

		yield* clickControl({ name: "Save note", role: "button" });
		yield* settle();

		yield* outcomes([
			["draft", () => controlValue({ label: "Title" }), "My draft"],
			["alert", alert, "no alert"],
			["save state", saveState, "All changes saved"],
		]);
	},
);

screens.it(
	"deleting a note returns to the list, which no longer shows it",
	[editingNote()],
	function* ({ clickControl, route, settle, shownNotes, visitNotes }) {
		yield* visitNotes();
		yield* settle();
		expect(yield* shownNotes()).toStrictEqual(["First note"]);
		yield* clickControl({ name: "First note", role: "link" });
		yield* settle();

		yield* clickControl({ name: "Delete note", role: "button" });
		yield* settle();

		yield* outcomes([
			["route", route, "/"],
			["notes", shownNotes, ["no notes yet"]],
		]);
	},
);

screens.it(
	"deleting a note that changed elsewhere shows the conflict and keeps the editor open",
	[editingNote(), noteRevisedElsewhere("Saved elsewhere")],
	function* ({ alert, clickControl, controlValue, route, settle }) {
		yield* clickControl({ name: "Delete note", role: "button" });
		yield* settle();

		yield* outcomes([
			["alert", alert, CONFLICT],
			["route", route, "/notes/1"],
			["draft", () => controlValue({ label: "Title" }), "First note"],
		]);
	},
);
