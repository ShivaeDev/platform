import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { installed, pageUpdates } from "#test/updates/story.tsx";

const DEEP = "/notes/42?view=full#end";

for (const system of ["Android", "iOS"] as const) {
	pageUpdates.it(
		`on ${system}, a person who restarts into an update stays on the screen they were on`,
		[installed({ system })],
		function* ({ click, goesTo, publishes, resumes, route, running }) {
			yield* goesTo(DEEP);
			yield* publishes("the second page");
			yield* resumes();

			yield* click("Restart");

			yield* outcomes([
				["running", () => running(), "the second page"],
				["route", () => route(), DEEP],
			]);
		},
	);

	pageUpdates.it(
		`on ${system}, an update that starts with the app reopens the screen the person left it on, and only that once`,
		[installed({ system })],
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
		`on ${system}, a link that opens the app goes to its screen, also when an update starts with the app`,
		[installed({ system })],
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
}

pageUpdates.it(
	"an app that starts without an update opens on its start page, wherever the person left it",
	[installed()],
	function* ({ closesAndReopens, goesTo, leaves, route }) {
		yield* goesTo(DEEP);
		yield* leaves();

		yield* closesAndReopens();

		expect(yield* route()).toBe("/");
	},
);
