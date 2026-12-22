import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt, refusalOf } from "#test/attempt.ts";
import { duplicateSave, hiddenSaves, refusedTarget, roleScreen } from "#test/roleScreen.ts";

const SAVE = { name: "Save", role: "button" } as const;
const RESULT = { name: "Result", role: "status" } as const;

roleScreen.it(
	"acts on and reads the one visible target with a role and name, and tells each step by them",
	[hiddenSaves],
	function* ({ click, enter, story, submit, text, value }) {
		yield* click(SAVE);
		expect(text(RESULT)).toBe("Saved");

		yield* enter({ label: "Email" }, "alice@example.test");
		expect(value({ label: "Email" })).toBe("alice@example.test");

		yield* submit({ name: "Profile", role: "form" });
		expect(text({ name: /result/iu, role: "status" })).toBe("Submitted alice@example.test");

		expect(story.lines.slice(1)).toStrictEqual([
			'click button named "Save"',
			'read status named "Result": "Saved"',
			'enter a value in field labelled "Email"',
			'read the value in field labelled "Email": "alice@example.test"',
			'submit form named "Profile"',
			'read status named /result/iu: "Submitted alice@example.test"',
		]);
	},
);

roleScreen.it(
	"a role and name that match nothing, or several targets, list the visible candidates",
	[duplicateSave],
	function* ({ click, find, text }) {
		const missing = refusedTarget('0 matches for button named "Missing"', '  - button named "Save"');
		yield* outcomes([
			["clicking nothing", () => attempt(click({ name: "Missing", role: "button" })), missing],
			["clicking one of two", () => attempt(click(SAVE)), refusedTarget('2 matches for button named "Save"', '  - button named "Save"')],
			["finding nothing in time", () => attempt(find({ name: "Missing", role: "button" }, { timeout: 40 })), missing],
			[
				"reading another role",
				() => refusalOf(() => text({ name: "Result", role: "heading" })),
				'threw: The screen has 0 matches for heading named "Result".',
			],
		]);
	},
);

roleScreen.it(
	"find answers with the element, and reading an element's accessibility tells no line",
	[],
	function* ({ accessible, find, saveButton, story }) {
		const save = yield* find("#save");

		expect(save).toBe(saveButton());
		expect(accessible(save)).toStrictEqual({ name: "Save", role: "button" });
		expect(story.lines).toStrictEqual(["find #save"]);
	},
);
