import { expect } from "@effect/vitest";
import { attempt, refusal, refusalOf } from "#test/attempt.ts";
import { interactionScreen } from "#test/interactionScreen.tsx";
import { fieldAndButtonShareName, fieldsShareLabel, screenApp } from "#test/screenApp.ts";

const FOCUS = { name: "Focus", role: "status" } as const;

for (const [label, entered] of [
	["Password", "correct horse"],
	["Due date", "2026-12-08"],
	["Start time", "09:30"],
] as const) {
	interactionScreen.it(`enters a value in the ${label} field by its label and reads it back`, [], function* ({ enter, value }) {
		expect(value({ label })).toBe("");

		yield* enter({ label }, entered);

		expect(value({ label })).toBe(entered);
	});

	interactionScreen.it(`blurs the ${label} field by its label`, [], function* ({ blur, focus, text }) {
		yield* focus({ label });
		expect(text(FOCUS)).toBe(label);

		yield* blur({ label });

		expect(text(FOCUS)).toBe("Outside");
	});
}

interactionScreen.it("tells each field verb by the field's label", [], function* ({ blur, enter, narration, value }) {
	yield* enter({ label: "Password" }, "correct horse");
	value({ label: "Password" });
	yield* blur({ label: /pass/iu });

	expect(narration()).toStrictEqual([
		'enter a value in field labelled "Password"',
		'read the value in field labelled "Password": "correct horse"',
		"blur field labelled /pass/iu",
	]);
});

const MISSING = 'The screen has 0 matches for field labelled "Passcode".';

interactionScreen.it("enter refuses a label no visible field has", [], function* ({ enter }) {
	expect(yield* refusal(enter({ label: "Passcode" }, "correct horse"))).toBe(`died: ${MISSING}`);
});

interactionScreen.it("value refuses a label no visible field has", [], function* ({ value }) {
	expect(yield* refusalOf(() => value({ label: "Passcode" }))).toBe(`threw: ${MISSING}`);
});

interactionScreen.it("blur refuses a label no visible field has", [], function* ({ blur }) {
	expect(yield* refusal(blur({ label: "Passcode" }))).toBe(`died: ${MISSING}`);
});

interactionScreen.it("focus refuses a label no visible field has", [], function* ({ focus }) {
	expect(yield* refusal(focus({ label: "Passcode" }))).toBe(`died: ${MISSING}`);
});

interactionScreen.it("presses a key on the Password field by its label", [], function* ({ pressKey, text }) {
	expect(text({ name: "Keys", role: "status" })).toBe("None");

	yield* pressKey({ label: "Password" }, "Enter");

	expect(text({ name: "Keys", role: "status" })).toBe("down Enter, up Enter");
});

interactionScreen.it("refuses a role and name that reach a native form field and names its label", [], function* ({ pressKey }) {
	expect(yield* attempt(pressKey({ name: "Name", role: "textbox" }, "Enter"))).toBe(
		'died: The screen\'s textbox named "Name" is a native form field.\nhelp: Name this field with { label: "Name" }; role and name reach every other element.',
	);
});

screenApp.it("enters a value in the Search field although a Search button shares its name", [fieldAndButtonShareName], function* ({ enter, value }) {
	expect(value({ label: "Search" })).toBe("");

	yield* enter({ label: "Search" }, "cats");

	expect(value({ label: "Search" })).toBe("cats");
});

screenApp.it("refuses a label that two fields share", [fieldsShareLabel], function* ({ enter }) {
	expect(yield* refusal(enter({ label: "Note" }, "Buy milk"))).toBe('died: The screen has 2 matches for field labelled "Note".');
});
