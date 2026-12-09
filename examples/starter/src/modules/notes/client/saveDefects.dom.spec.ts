import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { editingNote, notesRoute, saveDefect, screens } from "#modules/notes/test-support/screens.ts";

for (const [screen, label, button, message] of [
	[notesRoute(), "New note", "Add note", "Something went wrong. Try again."],
	[editingNote(), "Title", "Save note", "Something went wrong. Try again."],
] as const) {
	screens.it(
		`a defect from ${button} shows the failure host's notice without its cause and keeps the draft`,
		[screen, saveDefect()],
		function* ({ alert, clickControl, controlValue, enterControl, settle }) {
			yield* enterControl({ label }, "Keep my draft");
			expect(yield* alert()).toBe("no alert");

			yield* clickControl({ name: button, role: "button" });
			yield* settle();

			yield* outcomes([
				["alert", alert, message],
				["draft", () => controlValue({ label }), "Keep my draft"],
			]);
		},
	);
}
