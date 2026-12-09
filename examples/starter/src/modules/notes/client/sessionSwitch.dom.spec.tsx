import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliceSession, screens } from "#modules/notes/test-support/screens.ts";

screens.it(
	"switching to bob's session replaces alice's cached notes and clears her draft",
	[aliceSession()],
	function* ({ controlValue, enterControl, settle, settleQuery, shownNotes, switchSession }) {
		yield* enterControl({ label: "New note" }, "Alice's private draft");
		expect(yield* shownNotes()).toStrictEqual(["Alice's saved note"]);

		yield* switchSession("bob");
		yield* settleQuery();
		yield* settle();

		yield* outcomes([
			["notes", shownNotes, ["no notes yet"]],
			["draft", () => controlValue({ label: "New note" }), ""],
		]);
	},
);
