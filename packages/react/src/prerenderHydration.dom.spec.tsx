import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { aliceRemembered, hydratedAt, hydrations, openedFromAppShellAt } from "#test/prerender/hydration.tsx";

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

hydrations.it(
	"a session remembered on this device hydrates the sent welcome page without a mismatch and keeps it on screen until alice's home replaces it",
	[aliceRemembered, hydratedAt("/")],
	function* ({ frames, headingAppears, hydrationProblems }) {
		yield* headingAppears("Your tallies");

		yield* outcomes([
			["screens", () => frames(), ["Welcome to Tally", "Your tallies"]],
			["hydration problems", () => hydrationProblems(), []],
		]);
	},
);

hydrations.it(
	"following a link from the hydrated welcome page gives the document the about page's title and description",
	[hydratedAt("/")],
	function* ({ description, follow, title }) {
		expect([yield* title(), yield* description()]).toStrictEqual(["Tally", "Count anything, together."]);

		yield* follow("About Tally");

		yield* outcomes([
			["title", () => title(), "About Tally"],
			["description", () => description(), "What Tally is for"],
		]);
	},
);

hydrations.it(
	"following a link from the hydrated about page to a page that names no head gives the document the app's own title and description back",
	[hydratedAt("/about")],
	function* ({ description, follow, title }) {
		expect([yield* title(), yield* description()]).toStrictEqual(["About Tally", "What Tally is for"]);

		yield* follow("Back to the welcome page");

		yield* outcomes([
			["title", () => title(), "Tally"],
			["description", () => description(), "Count anything, together."],
		]);
	},
);

hydrations.it(
	"a signed-in answer on an app page opened from the app shell gives the document that page's title",
	[openedFromAppShellAt("/notes")],
	function* ({ checkAnswers, title }) {
		expect(yield* title()).toBe("Tally");

		yield* checkAnswers("alice");

		expect(yield* title()).toBe("Your notes");
	},
);
