import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

for (const history of [undefined, "the browser's own"] as const) {
	const given = history === undefined ? "its own history" : "the browser's history";
	const shown = history === undefined ? {} : { history };

	sessionApps.it(
		`a sign-out whose home needs a session goes on to sign-in with nothing to return to, in ${given}`,
		[openedAt("/notes", "alice", { ...shown, site: "a home that needs a session" })],
		function* ({ heading, path, returnTo, signOut, signOutSucceeds }) {
			yield* signOut();

			yield* signOutSucceeds();

			yield* outcomes([
				["heading", () => heading(), "Sign in"],
				["path", () => path(), "/sign-in"],
				["return to", () => returnTo(), "none"],
			]);
		},
	);

	for (const [viewer, page, shell] of [
		[undefined, "Welcome", false],
		["alice", "Home", true],
	] as const) {
		sessionApps.it(
			`${viewer ?? "a signed-out visitor"} at / of an app whose module owns / behind a session sees ${page}, in ${given}`,
			[openedAt("/", viewer, { ...shown, site: "a marketing home and a module home that needs a session" })],
			function* ({ heading, path, shelled }) {
				yield* outcomes([
					["heading", () => heading(), page],
					["path", () => path(), "/"],
					["in the shell", () => shelled(), shell],
				]);
			},
		);
	}

	for (const [viewer, page, shell] of [
		[undefined, "Welcome", false],
		["alice", "Home", true],
	] as const) {
		sessionApps.it(
			`${viewer ?? "a signed-out visitor"} at / of an app whose module owns / under a pathless signed-in layout sees ${page}, in ${given}`,
			[openedAt("/", viewer, { ...shown, site: "a marketing home and a module home under a pathless signed-in layout" })],
			function* ({ heading, path, shelled }) {
				yield* outcomes([
					["heading", () => heading(), page],
					["path", () => path(), "/"],
					["in the shell", () => shelled(), shell],
				]);
			},
		);
	}

	sessionApps.it(
		`signing out of a module that owns / lands on / and shows the marketing home, in ${given}`,
		[openedAt("/", "alice", { ...shown, site: "a marketing home and a module home that needs a session" })],
		function* ({ heading, path, shelled, signOut, signOutSucceeds }) {
			yield* signOut();

			yield* signOutSucceeds();

			yield* outcomes([
				["heading", () => heading(), "Welcome"],
				["path", () => path(), "/"],
				["in the shell", () => shelled(), false],
			]);
		},
	);

	sessionApps.it(
		`a signed-out visitor to / sees the marketing home outside the app's shell, in ${given}`,
		[openedAt("/", undefined, { ...shown, site: "a marketing home at / and an about page" })],
		function* ({ heading, path, shelled }) {
			yield* outcomes([
				["heading", () => heading(), "Welcome"],
				["path", () => path(), "/"],
				["in the shell", () => shelled(), false],
			]);
		},
	);

	sessionApps.it(
		`a signed-in viewer at / sees the app's own home in its shell, in ${given}`,
		[openedAt("/", "alice", { ...shown, site: "a marketing home at / and an about page" })],
		function* ({ heading, shelled }) {
			yield* outcomes([
				["heading", () => heading(), "Home"],
				["in the shell", () => shelled(), true],
			]);
		},
	);

	sessionApps.it(
		`signing out lands on / and shows the marketing home, in ${given}`,
		[openedAt("/notes", "alice", { ...shown, site: "a marketing home at / and an about page" })],
		function* ({ heading, path, shelled, signOut, signOutSucceeds }) {
			yield* signOut();

			yield* signOutSucceeds();

			yield* outcomes([
				["heading", () => heading(), "Welcome"],
				["path", () => path(), "/"],
				["in the shell", () => shelled(), false],
			]);
		},
	);

	sessionApps.it(
		`a pending sign-out keeps the signed-in page, and its success leaves the landing to the signed-out app, so no signed-in route at / loads, in ${given}`,
		[openedAt("/notes", "alice", { ...shown, site: "a home that needs a session and loads the count" })],
		function* ({ countReads, headingsShown, path, signOut, signOutSucceeds }) {
			yield* signOut();
			expect(yield* headingsShown()).toStrictEqual(["Notes for alice"]);

			yield* signOutSucceeds();

			yield* outcomes([
				["path", () => path(), "/sign-in"],
				["count reads", () => countReads(), 0],
			]);
		},
	);

	sessionApps.it(
		`a signed-out visitor who follows the marketing home to a signed-in route goes to sign-in with it to return to, in ${given}`,
		[openedAt("/", undefined, { ...shown, site: "a marketing home at / and an about page" })],
		function* ({ follow, heading, path, returnTo }) {
			yield* follow("Notes");

			yield* outcomes([
				["heading", () => heading(), "Sign in"],
				["path", () => path(), "/sign-in"],
				["return to", () => returnTo(), "/notes"],
			]);
		},
	);
}

for (const viewer of [undefined, "alice"] as const) {
	sessionApps.it(
		`a marketing page is open to ${viewer ?? "a signed-out visitor"} outside the app's shell`,
		[openedAt("/about", viewer, { site: "a marketing home at / and an about page" })],
		function* ({ heading, shelled }) {
			yield* outcomes([
				["heading", () => heading(), "About"],
				["in the shell", () => shelled(), false],
			]);
		},
	);
}

sessionApps.it(
	"a signed-in viewer at / of an app with a marketing home but no home of its own sees the marketing home",
	[openedAt("/", "alice", { site: "a marketing home and an about page but no home of its own" })],
	function* ({ heading, shelled }) {
		yield* outcomes([
			["heading", () => heading(), "Welcome"],
			["in the shell", () => shelled(), false],
		]);
	},
);

sessionApps.it(
	"a marketing route that asks for a session stops the app with an error that names it",
	[openedAt("/", undefined, { site: "a marketing page that asks for a session" })],
	function* ({ stopped }) {
		yield* outcomes([
			[
				"stopped because",
				() => stopped(),
				"The marketing route /pricing also declares signedIn or permission; a marketing route is public in both session states.",
			],
		]);
	},
);

sessionApps.it(
	"a signed-in viewer without the grant sees the not-found page at a guarded page under a marketing route",
	[openedAt("/blog/members", "alice", { routing: "its own not-found page", site: "a marketing blog with a members post that needs a grant" })],
	function* ({ heading, path }) {
		yield* outcomes([
			["heading", () => heading(), "Page not found"],
			["path", () => path(), "/blog/members"],
		]);
	},
);

sessionApps.it(
	"a signed-out visitor at a guarded page under a marketing route goes to sign-in with that page to return to",
	[openedAt("/blog/members", undefined, { site: "a marketing blog with a members post that needs a grant" })],
	function* ({ heading, path, returnTo }) {
		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
			["return to", () => returnTo(), "/blog/members"],
		]);
	},
);
