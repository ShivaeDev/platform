import { expect } from "vitest";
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

account.it(
	"erin's note stays until the news of her change reaches the page",
	[],
	function* ({ buttons, holds, opens, presses, reads, untilUpToDate }) {
		yield* opens("erin", "/settings");
		const [use = ""] = yield* buttons();
		const news = yield* holds("identity.accountPreferences.$changes");

		yield* presses(use);
		yield* news.arrives;
		yield* outcomes([["the page", () => reads(), ["Settings", expect.stringContaining("This device is on")]]]);

		yield* news.delivers;
		yield* untilUpToDate();
		yield* outcomes([["the page", () => reads(), ["Settings"]]]);
	},
);

account.it("erin's note stays while neither the answer nor the news of her change has come", [], function* (page) {
	const { buttons, holds, opens, presses, reads, untilUpToDate } = page;
	yield* opens("erin", "/settings");
	const [use = ""] = yield* buttons();
	const answer = yield* holds("identity.accountPreferences.set");
	const news = yield* holds("identity.accountPreferences.$changes");

	yield* presses(use);
	yield* answer.arrives;
	yield* outcomes([["the page", () => reads(), ["Settings", expect.stringContaining("This device is on")]]]);

	yield* news.delivers;
	yield* answer.delivers;
	yield* untilUpToDate();
	yield* outcomes([["the page", () => reads(), ["Settings"]]]);
});
