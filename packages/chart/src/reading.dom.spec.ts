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
		expect(heard(STEPS)).toBe("Wed: no value");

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
		expect([seen(STEPS), leadsTo(STEPS)]).toStrictEqual([[], "/days/Day 5"]);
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

chartsStory.it(
	"a click picks the day that is shown, also when a new one has moved it from under the mouse",
	[],
	function* ({ click, pointsAt, seen, text }) {
		yield* pointsAt(STEPS, 0.66);
		yield* click({ name: "Walk", role: "button" });
		yield* click({ name: "Walk", role: "button" });
		yield* pointsAt(STEPS, 0.66, "presses");
		expect([text({ name: "Wed", role: "heading" }), seen(STEPS)]).toStrictEqual(["Wed", ["Wed", "no value"]]);
	},
);

chartsStory.it("a day that is not over does not read as a bad one", [], function* ({ click, heard }) {
	yield* click({ name: "Walk", role: "button" });
	expect(heard(STEPS)).toBe("Day 5: 12,000 so far");
});

chartsStory.it("a chart that cannot be drawn takes only itself, and comes back as the person left it", [], function* ({ click, faults, heard }) {
	yield* click({ name: "By train", role: "button" });
	yield* click({ name: "Break or mend", role: "button" });
	expect([faults(), heard(KILOMETRES), heard(STEPS)]).toStrictEqual([["This chart can't be shown."], undefined, "Thu: 7,000"]);

	yield* click({ name: "Break or mend", role: "button" });
	expect([faults(), heard(KILOMETRES)]).toStrictEqual([[], "Thu: By car 2 km"]);
});

chartsStory.it("a job says when it began, also with its waiting put away", [], function* ({ click, heard }) {
	expect(heard("Jobs of the run")).toBe("Publish the packages: Waited 0 seconds from 1 minute, Ran 40 seconds");
	yield* click({ name: "Waited", role: "button" });
	expect(heard("Jobs of the run")).toBe("Publish the packages: Ran 40 seconds from 1 minute");
});
