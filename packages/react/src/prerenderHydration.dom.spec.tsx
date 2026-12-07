import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { hydratedAt, hydrations, openedFromAppShellAt } from "#test/prerender/hydration.tsx";

for (const [path, heading] of [
	["/", "Welcome to Tally"],
	["/about", "About Tally"],
] as const) {
	hydrations.it(
		`the browser hydrates the prerendered ${path} without a mismatch and keeps the server's markup while the session check runs`,
		[hydratedAt(path)],
		function* ({ heading: shown, hydrationProblems, keptServerMarkup }) {
			yield* outcomes([
				["heading", () => shown(), heading],
				["server markup kept", () => keptServerMarkup(), true],
				["hydration problems", () => hydrationProblems(), []],
			]);
		},
	);
}

hydrations.it(
	"a signed-out answer keeps the hydrated page on screen as it was",
	[hydratedAt("/about")],
	function* ({ checkAnswers, heading, hydrationProblems, keptServerMarkup }) {
		yield* checkAnswers("signed out");

		yield* outcomes([
			["heading", () => heading(), "About Tally"],
			["server markup kept", () => keptServerMarkup(), true],
			["hydration problems", () => hydrationProblems(), []],
		]);
	},
);

hydrations.it("a link on the hydrated page navigates in the browser", [hydratedAt("/")], function* ({ follow, heading, path }) {
	yield* follow("About Tally");

	yield* outcomes([
		["path", () => path(), "/about"],
		["heading", () => heading(), "About Tally"],
	]);
});

hydrations.it(
	"a signed-in answer on a hydrated marketing page renders the same page in alice's session",
	[hydratedAt("/about")],
	function* ({ checkAnswers, heading, path }) {
		yield* checkAnswers("alice");

		yield* outcomes([
			["path", () => path(), "/about"],
			["heading", () => heading(), "About Tally"],
		]);
	},
);

hydrations.it(
	"an app page opened before the session check answers shows the checking screen and stays at its address",
	[openedFromAppShellAt("/notes")],
	function* ({ path, status }) {
		yield* outcomes([
			["status", () => status(), "Checking your session"],
			["path", () => path(), "/notes"],
		]);
	},
);

hydrations.it(
	"a signed-in answer on an app page opened before the check renders the page for alice",
	[openedFromAppShellAt("/notes")],
	function* ({ checkAnswers, heading, path }) {
		yield* checkAnswers("alice");

		expect([yield* path(), yield* heading()]).toStrictEqual(["/notes", "Notes"]);
	},
);
