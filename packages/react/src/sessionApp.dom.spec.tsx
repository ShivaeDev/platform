import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

sessionApps.it("a signed-out visitor reads a public route through the signed-out connection", [openedAt("/count")], function* ({ count, heading }) {
	yield* outcomes([
		["heading", () => heading(), "Count"],
		["count", () => count(), "3"],
	]);
});

sessionApps.it(
	"a signed-out visitor to a signed-in route is sent to sign-in with the requested location to return to",
	[openedAt("/notes?tab=recent#latest")],
	function* ({ heading, path, returnTo }) {
		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
			["return to", () => returnTo(), "/notes?tab=recent#latest"],
		]);
	},
);

sessionApps.it(
	"signing in returns to the requested location, where the route reads the new session",
	[openedAt("/notes?tab=recent#latest")],
	function* ({ heading, location, signIn }) {
		yield* signIn();

		yield* outcomes([
			["heading", () => heading(), "Notes for alice"],
			["location", () => location(), "/notes?tab=recent#latest"],
		]);
	},
);

sessionApps.it(
	"a signed-out query that answers Unauthorized asks for one session check, and a signed-out answer does not ask again",
	[openedAt("/diary", undefined, { checkAnswers: "signed out" })],
	function* ({ diary, diaryReads, sessionChecks }) {
		yield* outcomes([
			["diary", () => diary(), "Sign in to read"],
			["session checks", () => sessionChecks(), 1],
			["diary reads", () => diaryReads(), 1],
		]);
	},
);

sessionApps.it(
	"a signed-in viewer follows the home page's link to a signed-in route",
	[openedAt("/", "alice")],
	function* ({ follow, heading, path }) {
		expect(yield* heading()).toBe("Home");

		yield* follow("Notes");

		yield* outcomes([
			["heading", () => heading(), "Notes for alice"],
			["path", () => path(), "/notes"],
		]);
	},
);

for (const path of ["/admin", "/admin/reports", "/admin/reports/new", "/admin/reports/7"]) {
	sessionApps.it(
		`a viewer without the admin page's permission sees the app's not-found page in its shell at ${path}`,
		[openedAt(path, "alice", { routing: "its own not-found page" })],
		function* ({ location, shellHeading }) {
			yield* outcomes([
				["heading in the shell", () => shellHeading(), "Page not found"],
				["location", () => location(), path],
			]);
		},
	);
}

for (const [path, shown] of [
	["/admin", "Admin index"],
	["/admin/reports/new", "New report"],
	["/admin/reports/7", "Report"],
] as const) {
	sessionApps.it(`a viewer with the admin page's permission opens ${path}`, [openedAt(path, "alice, who may read reports")], function* ({ heading }) {
		expect(yield* heading()).toBe(shown);
	});
}

sessionApps.it(
	"a route whose own loader fails with Forbidden renders the app's not-found page without the refusal's message",
	[openedAt("/sealed", "alice", { caught: "the loader's refusal as not found", routing: "its own not-found page" })],
	function* ({ location, shellHeading, shellText }) {
		yield* outcomes([
			["heading in the shell", () => shellHeading(), "Page not found"],
			["location", () => location(), "/sealed"],
			["refusal shown", () => shellText().pipe(Effect.map((shown) => shown.includes("Sealed"))), false],
		]);
	},
);

sessionApps.it(
	"an unknown path renders the app's not-found page inside its shell",
	[openedAt("/nowhere", undefined, { routing: "its own not-found page" })],
	function* ({ location, shellHeading }) {
		yield* outcomes([
			["heading in the shell", () => shellHeading(), "Page not found"],
			["location", () => location(), "/nowhere"],
		]);
	},
);

sessionApps.it(
	"the app's admin shell stays mounted while the viewer moves between two modules' admin pages",
	[openedAt("/admin/reports", "alice, who may read reports", { routing: "an admin shell around its admin pages" })],
	function* ({ adminShellMount, follow, heading }) {
		const opened = yield* adminShellMount();
		yield* follow("Audit page");
		yield* outcomes([
			["heading", () => heading(), "Audit"],
			["admin shell mount", () => adminShellMount(), opened],
		]);
		yield* follow("Reports page");
		yield* outcomes([
			["heading", () => heading(), "Reports"],
			["admin shell mount", () => adminShellMount(), opened],
		]);
	},
);

sessionApps.it(
	"the app's admin shell receives exactly the admin pages the viewer may open",
	[openedAt("/admin/reports", "alice, who may read reports", { routing: "an admin shell around its admin pages" })],
	function* ({ adminShellPages, follow, heading }) {
		yield* outcomes([["admin shell pages", () => adminShellPages(), ["Audit page", "Reports page"]]]);
		yield* follow("Audit page");
		yield* outcomes([
			["heading", () => heading(), "Audit"],
			["admin shell pages", () => adminShellPages(), ["Audit page", "Reports page"]],
		]);
	},
);

sessionApps.it(
	"a viewer who may only manage access sees only the access page in the app's admin shell",
	[openedAt("/admin/access", "bob, who may manage access", { routing: "an admin shell around its admin pages" })],
	function* ({ adminShellPages, heading }) {
		yield* outcomes([
			["heading", () => heading(), "Access"],
			["admin shell pages", () => adminShellPages(), ["Access page"]],
		]);
	},
);

sessionApps.it(
	"a signed-out visitor to a guarded admin page goes to sign-in with the page to return to",
	[openedAt("/admin/reports", undefined, { routing: "its own not-found page" })],
	function* ({ heading, path, returnTo }) {
		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
			["return to", () => returnTo(), "/admin/reports"],
		]);
	},
);

sessionApps.it(
	"with no not-found page of the app's own, a refusal renders the router's default not-found screen",
	[openedAt("/admin/reports", "alice")],
	function* ({ location, shellText }) {
		yield* outcomes([
			["shell", () => shellText(), "Not Found"],
			["location", () => location(), "/admin/reports"],
		]);
	},
);

sessionApps.it(
	"a route's render error shows the route's error screen and reaches the platform's error route once",
	[openedAt("/broken", undefined, { caught: "a broken screen" })],
	function* ({ errorReports, heading }) {
		yield* outcomes([
			["heading", () => heading(), "Broken"],
			["reports", () => errorReports(), [{ kind: "error", message: "Broken screen", url: window.location.href }]],
		]);
	},
);

sessionApps.it(
	"signing out lands on the home page once, which an app open to signed-out visitors shows them",
	[openedAt("/notes", "alice")],
	function* ({ heading, signOut, signOutSucceeds, visits }) {
		yield* signOut();

		yield* signOutSucceeds();

		yield* outcomes([
			["heading", () => heading(), "Home"],
			["visits", () => visits(), ["/"]],
		]);
	},
);
