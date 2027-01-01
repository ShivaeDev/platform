import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { account } from "#test/accountStory.ts";

account.it(
	"erin has moved from Kiritimati: her page says that the device is on another time, she takes it over, and the note is gone for good",
	[],
	function* ({ buttons, opens, presses, reads, untilUpToDate }) {
		yield* opens("erin", "/settings");
		const [use = ""] = yield* buttons();
		const here = use.replace("Use ", "");
		yield* outcomes([
			[
				"the note",
				() => reads(),
				["Settings", `This device is on ${here}. Your days follow Line Islands Time. Days that are over stay as they are.`],
			],
		]);

		yield* presses(use);
		yield* untilUpToDate();

		yield* outcomes([["the page", () => reads(), ["Settings"]]]);
		yield* opens("erin", "/settings");
		yield* outcomes([["the page, opened again", () => reads(), ["Settings"]]]);
	},
);
