import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, pageUpdates } from "#test/updates/story.tsx";

const DEEP = "/notes/42?view=full#end";
const NOTICED_ON = "/notes?tag=home";

for (const system of ["Android", "iOS"] as const) {
	pageUpdates.it(
		`on ${system}, a person who restarts into an update stays on the screen they are on then, also when the phone refuses the first restart`,
		[installed({ system })],
		function* ({ click, goesTo, problem, publishes, refusesRestarts, resumes, route, running }) {
			yield* goesTo(NOTICED_ON);
			yield* publishes("the second page");
			yield* resumes();
			yield* refusesRestarts(true);

			yield* click("Restart");
			yield* outcomes([
				["problem", () => problem(), "That did not work"],
				["running", () => running(), "the installed page"],
				["route", () => route(), NOTICED_ON],
			]);

			yield* refusesRestarts(false);
			yield* goesTo(DEEP);
			yield* click("Restart");
			yield* outcomes([
				["running", () => running(), "the second page"],
				["route", () => route(), DEEP],
			]);
		},
	);
}

pageUpdates.it(
	"a page that loads again and starts the waiting update stays on its screen, not the one of a refused restart, the one left earlier or the launch link's",
	[installed()],
	function* ({ click, closesAndReopens, goesTo, leaves, pageReloads, publishes, refusesRestarts, resumes, route, running }) {
		yield* closesAndReopens("com.example.notes://join/k7");
		yield* publishes("the second page");
		yield* goesTo(NOTICED_ON);
		yield* leaves();
		yield* resumes();
		yield* refusesRestarts(true);
		yield* click("Restart");
		yield* refusesRestarts(false);
		yield* goesTo(DEEP);

		yield* pageReloads();

		yield* outcomes([
			["running", () => running(), "the second page"],
			["route", () => route(), DEEP],
		]);
	},
);

pageUpdates.it(
	"an update that starts with the app reopens the screen the person left it on, and only that once",
	[installed()],
	function* ({ closesAndReopens, goesTo, leaves, publishes, resumes, route, running }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* goesTo(DEEP);
		yield* leaves();

		yield* closesAndReopens();
		yield* outcomes([
			["running", () => running(), "the second page"],
			["route", () => route(), DEEP],
		]);

		yield* leaves();
		yield* closesAndReopens();
		expect(yield* route()).toBe("/");
	},
);

pageUpdates.it(
	"a link that opens the app goes to its screen, also when an update starts with the app",
	[installed()],
	function* ({ closesAndReopens, goesTo, leaves, publishes, resumes, route, running }) {
		yield* publishes("the second page");
		yield* resumes();
		yield* goesTo(DEEP);
		yield* leaves();

		yield* closesAndReopens("com.example.notes://join/k7");

		yield* outcomes([
			["running", () => running(), "the second page"],
			["route", () => route(), "/join/k7"],
		]);
	},
);

pageUpdates.it(
	"on Android, each back after a restart goes one screen back as before it, and from the first screen leaves the app",
	[installed({ system: "Android" })],
	function* ({ click, goesTo, pressesBack, publishes, resumes, route }) {
		yield* goesTo(NOTICED_ON);
		yield* publishes("the second page");
		yield* resumes();
		yield* goesTo(DEEP);
		yield* click("Restart");
		expect(yield* route()).toBe(DEEP);

		yield* outcomes([
			["first back", () => pressesBack(), NOTICED_ON],
			["second back", () => pressesBack(), "/"],
			["third back", () => pressesBack(), "another app"],
		]);
	},
);

pageUpdates.it(
	"on iOS, the page's own back button goes one screen back after a restart, and stops at the first screen",
	[installed({ system: "iOS" })],
	function* ({ click, goesTo, pressesPageBack, publishes, resumes, route }) {
		yield* goesTo(NOTICED_ON);
		yield* publishes("the second page");
		yield* resumes();
		yield* goesTo(DEEP);
		yield* click("Restart");
		expect(yield* route()).toBe(DEEP);

		yield* outcomes([
			["first back", () => pressesPageBack(), NOTICED_ON],
			["second back", () => pressesPageBack(), "/"],
			["third back", () => pressesPageBack(), "/"],
		]);
	},
);
