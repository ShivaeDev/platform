import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { olderBrowser } from "#test/session-app/olderBrowser.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

sessionApps.it("a signed-out visitor sees a page only for signed-out visitors", [openedAt("/join?returnTo=/notes")], function* ({ heading, path }) {
	yield* outcomes([
		["heading", () => heading(), "Join"],
		["path", () => path(), "/join"],
	]);
});

for (const [opened, landing, heading] of [
	["/join?returnTo=/notes", "/notes", "Notes for alice"],
	["/join", "/", "Home"],
	["/join?returnTo=https://elsewhere.example/notes", "/", "Home"],
	["/join?returnTo=//elsewhere.example/notes", "/", "Home"],
	[`/join?returnTo=${window.location.origin}/notes`, "/", "Home"],
] as const) {
	sessionApps.it(
		`a signed-in viewer who opens ${opened}, a page only for signed-out visitors, goes on to ${landing}`,
		[openedAt(opened, "alice")],
		function* ({ heading: shown, location }) {
			yield* outcomes([
				["location", () => location(), landing],
				["heading", () => shown(), heading],
			]);
		},
	);
}

sessionApps.it(
	"signing in with an older browser goes on to the location it was asked to return to",
	[olderBrowser, openedAt("/join?returnTo=/notes")],
	function* ({ location, signIn }) {
		yield* signIn();

		expect(yield* location()).toBe("/notes");
	},
);

sessionApps.it(
	"signing in on a page only for signed-out visitors goes on to the location it was asked to return to",
	[openedAt("/join?returnTo=/notes")],
	function* ({ heading, location, signIn }) {
		yield* signIn();

		yield* outcomes([
			["location", () => location(), "/notes"],
			["heading", () => heading(), "Notes for alice"],
		]);
	},
);
