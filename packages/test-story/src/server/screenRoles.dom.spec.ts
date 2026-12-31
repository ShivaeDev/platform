import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { attempt } from "#test/attempt.ts";
import { duplicateSave, hiddenSaves, roleScreen, stillLoading } from "#test/roleScreen.ts";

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
	"a target that is not there is answered with what is, and one of several with how to choose",
	[duplicateSave],
	function* ({ click, enter, find, findText }) {
		const missing = 'died: The screen has 0 matches for button named "Missing".\nEach button on screen: "Save", ""';
		yield* outcomes([
			["clicking nothing", () => attempt(click({ name: "Missing", role: "button" })), missing],
			["finding nothing in time", () => attempt(find({ name: "Missing", role: "button" }, { timeout: 40 })), missing],
			[
				"clicking one of two",
				() => attempt(click(SAVE)),
				'died: The screen has 2 matches for button named "Save".\nhelp: Look inside the part you mean with within or dialog, or name one of them exactly.',
			],
			[
				"a role that is not there",
				() => attempt(click({ name: "Save", role: "link" })),
				[
					'died: The screen has 0 matches for link named "Save".',
					"No link is on screen, but:",
					'  button "Save"',
					'  form "Profile"',
					'  textbox "Email"',
					'  status "Result"',
				].join("\n"),
			],
			[
				"a wrong label",
				() => attempt(enter({ label: "E-mail" }, "a")),
				'died: The screen has 0 matches for field labelled "E-mail".\nEach field on screen: "Email"',
			],
			[
				"a part of a text",
				() => attempt(findText("Read", { timeout: 40 })),
				'died: The screen has 0 matches for text "Read".\nhelp: It stands inside "Ready". A string is the whole text of an element, so look for a part with a regular expression.',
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

roleScreen.it("a step whose target is missing while the page is busy names the wait that it lacks", [stillLoading], function* ({ click }) {
	expect(yield* attempt(click({ name: "Continue", role: "button" }))).toBe(
		'died: The screen has 0 matches for button named "Continue".\nEach button on screen: "Save", ""\nhelp: The page is still busy. `yield* settle()` before this step.',
	);
});
