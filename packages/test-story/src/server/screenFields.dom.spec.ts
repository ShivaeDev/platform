import { expect } from "@effect/vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt, refusal, refusalOf } from "#test/attempt.ts";
import { interactionScreen } from "#test/interactionScreen.tsx";
import { screenApp, sharedLabels } from "#test/screenApp.ts";

interactionScreen.it("enters password, date and time fields as a person does and reads them back", [], function* ({ enter, fieldEvents, value }) {
	for (const [label, entered] of [
		["Password", "correct horse"],
		["Due date", "2026-12-08"],
		["Start time", "09:30"],
	] as const) {
		expect(value({ label })).toBe("");
		yield* enter({ label }, entered);
		expect(value({ label })).toBe(entered);
		expect(fieldEvents()).toStrictEqual(["focusin", "input", "change"]);
	}
});

screenApp.it("a label names one visible field, whatever else shares its words", [sharedLabels], function* ({ enter, pressKey, value }) {
	yield* enter({ label: "Search" }, "cats");
	yield* enter({ label: "draft" }, "a longer text");

	yield* outcomes([
		["a field beside a button with its name", () => value({ label: "Search" }), "cats"],
		["a text area", () => value({ label: "draft" }), "a longer text"],
		["a missing label", () => refusal(enter({ label: "Passcode" }, "1")), 'died: The screen has 0 matches for field labelled "Passcode".'],
		["a label of two fields", () => refusal(enter({ label: "Note" }, "Buy milk")), 'died: The screen has 2 matches for field labelled "Note".'],
		[
			"a field by role and name",
			() => attempt(pressKey({ name: "Search", role: "textbox" }, "Enter")),
			'died: The screen\'s textbox named "Search" is a native form field.\nhelp: Name this field with { label: "Search" }; role and name reach every other element.',
		],
	]);
});

interactionScreen.it(
	"selects an option by its value and reads the choices as they show",
	[],
	function* ({ fieldEvents, narration, select, selection }) {
		const target = { label: "Destination" };
		expect(selection(target).value).toBe("lon");

		yield* select(target, "par");
		expect(fieldEvents()).toStrictEqual(["focusin", "change"]);

		expect(selection(target)).toStrictEqual({
			options: [
				{ label: "London", value: "lon" },
				{ label: "Paris", value: "par" },
			],
			value: "par",
		});
		expect(narration()).toContain(
			'read the selection in field labelled "Destination": {"options":[{"label":"London","value":"lon"},{"label":"Paris","value":"par"}],"value":"par"}',
		);
	},
);

interactionScreen.it("refuses to select what the person could not choose", [], function* ({ select, selection }) {
	yield* outcomes([
		[
			"a missing option",
			() => refusal(select({ label: "Destination" }, "nyc")),
			'died: The screen\'s field labelled "Destination" has no option "nyc".',
		],
		[
			"a disabled select",
			() => refusal(select({ label: "Archived destination" }, "rom")),
			'died: The screen\'s field labelled "Archived destination" is disabled.',
		],
		["a text field", () => refusal(select({ label: "Name" }, "par")), 'died: The screen\'s field labelled "Name" is not a select.'],
		["reading a text field", () => refusalOf(() => selection({ label: "Name" })), 'threw: The screen\'s field labelled "Name" is not a select.'],
	]);
});
