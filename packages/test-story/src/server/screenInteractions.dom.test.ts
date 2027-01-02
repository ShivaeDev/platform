import { expect } from "@effect/vitest";
import { outcomes } from "#server/outcomes.ts";
import { refusal } from "#test/attempt.ts";
import { interactionScreen } from "#test/interactionScreen.ts";

const NAME = { label: "Name" } as const;
const FOCUS = { name: "Focus", role: "status" } as const;

interactionScreen.it(
	"focus, keys, blur and hover reach the page's handlers and tell a line each",
	[],
	function* ({ blur, focus, hover, narration, pressKey, text }) {
		yield* focus(NAME);
		expect(text(FOCUS)).toBe("Name");

		yield* pressKey(NAME, "Enter", { ctrlKey: true });
		yield* blur(NAME);
		yield* hover({ name: "Help", role: "button" });

		expect(narration().filter((line) => !line.startsWith("read"))).toStrictEqual([
			'focus field labelled "Name"',
			'press "Enter" on field labelled "Name"',
			'blur field labelled "Name"',
			'hover over button named "Help"',
		]);
		yield* outcomes([
			["keys", () => text({ name: "Keys", role: "status" }), "down Enter with Control, up Enter with Control"],
			["focus after the blur", () => text(FOCUS), "Outside"],
			["mouse", () => text({ name: "Hover", role: "status" }), "Mouse"],
			["pointer", () => text({ name: "Pointer", role: "status" }), "mouse"],
		]);
	},
);

interactionScreen.it("refuses a target whose screen the page has replaced", [], function* ({ detachesScreen, previousScreen }) {
	expect(previousScreen.value(NAME)).toBe("");

	yield* detachesScreen();

	yield* outcomes([
		[
			"by selector",
			() => refusal(previousScreen.enter('[name="name"]', "Morning walk")),
			'died: The screen\'s [name="name"] is detached from the document.',
		],
		[
			"by label",
			() => refusal(previousScreen.enter(NAME, "Morning walk")),
			'died: The screen\'s field labelled "Name" is detached from the document.',
		],
	]);
});
