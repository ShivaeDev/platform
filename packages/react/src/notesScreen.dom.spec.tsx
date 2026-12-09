import { expect } from "vitest";
import { notesScreen } from "#test/notesScreen.tsx";

notesScreen.it("a command's change reaches the rendered notes through the live subscription", [], function* ({ click, settle, text }) {
	yield* settle();
	expect(text("output")).toBe("");

	yield* click({ name: "Add", role: "button" });
	yield* settle();

	expect(text("output")).toBe("Morning walk");
});
