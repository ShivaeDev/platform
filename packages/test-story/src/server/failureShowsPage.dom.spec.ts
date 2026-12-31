import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { interactionScreen } from "#test/interactionScreen.tsx";
import { portalScreen } from "#test/portalScreen.tsx";

interactionScreen.it(
	"a failure shows what alice filled in, and keeps her password to itself",
	[],
	function* ({ click, enter, select, stateInFailures }) {
		yield* enter({ label: "Name" }, "Alice");
		yield* enter({ label: "Password" }, "correct horse");
		yield* click('input[type="checkbox"]');
		yield* select({ label: "Destination" }, "Paris");

		yield* outcomes([
			[
				"fields",
				() => stateInFailures().fields,
				[
					"Name: Alice",
					"Password: (hidden)",
					"Due date: (empty)",
					"Start time: (empty)",
					"Window seat: checked",
					"Destination: par",
					"Archived destination: rom",
				],
			],
			["the page's text", () => stateInFailures().text, expect.not.stringContaining("Paris")],
		]);
	},
);

portalScreen.it("a failure shows the page, the sheet that is open over it and the notice in the corner", [], function* ({ stateInFailures }) {
	yield* outcomes([
		["fields", () => stateInFailures().fields, []],
		["text", () => stateInFailures().text, "Load news\nReady\nDeleted the news\nUndo"],
	]);
});
