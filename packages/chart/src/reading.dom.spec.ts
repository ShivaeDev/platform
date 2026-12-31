import { expect } from "vitest";
import { chartsStory } from "#test/chartsStory.ts";

const STEPS = "Steps this week";
const KILOMETRES = "Kilometres this week";

chartsStory.it(
	"a person who cannot see a chart hears the newest value and walks through the others with the keyboard",
	[],
	function* ({ heard, seen, types }) {
		expect(heard(STEPS)).toBe("Thu: 7,000");

		yield* types(STEPS, "Home", "ArrowRight");
		expect([heard(STEPS), seen(STEPS)]).toStrictEqual(["Tue: 9,000", ["Tue", "9,000Steps"]]);
		yield* types(STEPS, "ArrowRight");
		expect(heard(STEPS)).toBe("Wed: nothing");

		yield* types(STEPS, "Escape");
		expect(seen(STEPS)).toStrictEqual([]);
	},
);

chartsStory.it(
	"the mouse shows the nearest day with a link to it, which stays the same day when a new one comes in",
	[],
	function* ({ click, leadsTo, leaves, pointsAt, seen }) {
		yield* pointsAt(STEPS, 0.4);
		expect([seen(STEPS), leadsTo(STEPS)]).toStrictEqual([["Tue", "9,000Steps"], "/days/Tue"]);

		yield* click({ name: "Walk", role: "button" });
		expect(seen(STEPS)).toStrictEqual(["Tue", "9,000Steps"]);

		yield* leaves(STEPS);
		expect([seen(STEPS), leadsTo(STEPS)]).toStrictEqual([[], undefined]);
	},
);

chartsStory.it("a finger picks a day, and its values stay when the finger is lifted", [], function* ({ leaves, pointsAt, seen, text }) {
	yield* pointsAt(STEPS, 0, "presses");
	yield* leaves(STEPS, "touch");
	expect([text({ name: "Mon", role: "heading" }), seen(STEPS)]).toStrictEqual(["Mon", ["Mon", "4,000Steps"]]);
});

chartsStory.it("a series that a person puts away leaves the axis and what is read, until they bring it back", [], function* ({ axis, click, heard }) {
	const both = ["20", "15", "10", "5", "0"].map((each) => `${each} km`);
	expect([axis(KILOMETRES), heard(KILOMETRES)]).toStrictEqual([both, "Thu: By train 16 km, By car 2 km"]);

	yield* click({ name: "By train", role: "button" });
	expect([axis(KILOMETRES), heard(KILOMETRES)]).toStrictEqual([["6 km", "4 km", "2 km", "0 km"], "Thu: By car 2 km"]);

	yield* click({ name: "By train", role: "button" });
	expect(axis(KILOMETRES)).toStrictEqual(both);
});
