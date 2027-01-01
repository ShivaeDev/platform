import "#test/calendarHere.ts";
import { expect } from "vitest";
import { Day, Days } from "@shivaedev/identity/day.ts";
import { DaysPicker } from "#DaysPicker.ts";
import { drawnStory } from "#test/drawnStory.ts";
import { says } from "#test/saidPage.ts";

const today = Day.make("2027-01-11");
const tuesday = Day.make("2027-01-12");
const taken = [Day.make("2027-01-18")];
const TUESDAY = "Tuesday, January 12, 2027";

const picksDays = drawnStory.draws((h, has) =>
	DaysPicker(h, "When", {
		onPick: ({ from, to }) => says(`${from} ${to}`),
		taken,
		today,
		value: has(`${tuesday} ${tuesday}`) ? Days.make({ from: tuesday, to: has(`${tuesday} 2027-01-14`) ? Day.make("2027-01-14") : tuesday }) : null,
	}),
);

drawnStory.it(
	"with the keyboard she sees the days that she is about to pick, and a screen reader says each of them as picked",
	[picksDays],
	function* ({ controls, exists, presses, told, typesKey }) {
		yield* presses(TUESDAY);
		yield* typesKey("ArrowRight");
		expect(exists("[data-reach]")).toBe(true);
		yield* typesKey("ArrowRight");
		yield* typesKey("Enter");
		expect(told()).toBe(`${tuesday} ${tuesday},${tuesday} 2027-01-14`);
		const isPicked = [TUESDAY, "Wednesday, January 13, 2027", "Thursday, January 14, 2027", "Friday, January 15, 2027"].map((day) =>
			controls(day)[0]?.closest("td")?.getAttribute("aria-selected"),
		);
		expect(isPicked).toStrictEqual(["true", "true", "true", "false"]);
	},
);

drawnStory.it(
	"a day that somebody else has and a day that is over look closed and cannot be picked",
	[picksDays],
	function* ({ element, exists, presses, told }) {
		yield* presses("Monday, January 18, 2027");
		yield* presses("Sunday, January 10, 2027");
		expect(told()).toBe("");
		expect(element("[data-unavailable]")?.textContent).toBe("18");
		expect(exists("[data-today]")).toBe(true);
	},
);

drawnStory.it("she hears which days are taken and which are hers", [picksDays], function* ({ described, presses }) {
	yield* presses(TUESDAY);
	yield* presses("Thursday, January 14, 2027");
	const hears = [TUESDAY, "Wednesday, January 13, 2027", "Thursday, January 14, 2027", "Friday, January 15, 2027", "Monday, January 18, 2027"];
	expect(hears.flatMap(described)).toStrictEqual(["First day", "Picked", "Last day", "", "Taken"]);
});

drawnStory.it("going back to the first month, she keeps her place in the calendar", [picksDays], function* ({ focused, presses }) {
	yield* presses("Next month");
	yield* presses("Previous month");
	expect(focused()).toBe("Previous month");
});
