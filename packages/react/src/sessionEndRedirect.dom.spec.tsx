import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

sessionApps.it(
	"a viewer whose session the server ended lands once on the guest-only sign-in page at their next click, with the page to return to",
	[
		openedAt("/start", "alice", {
			checkAnswers: "only when the story answers",
			site: "a start page linking to a journal that reads the diary",
		}),
	],
	function* ({ follow, heading, path, returnTo, serverEndsSession, sessionCheckAnswers, visits }) {
		yield* serverEndsSession();
		yield* follow("Journal");

		yield* sessionCheckAnswers();

		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
			["return to", () => returnTo(), "/journal"],
			["visits", () => visits(), ["/journal", "/sign-in"]],
		]);
	},
);

sessionApps.it(
	"a viewer whose session the server ended sees the sign-in page outside the app's shell while the session check still reports them",
	[
		openedAt("/start", "alice", {
			checkAnswers: "only when the story answers",
			site: "a start page linking to a journal that reads the diary",
		}),
	],
	function* ({ follow, heading, path, serverEndsSession, shelled }) {
		yield* serverEndsSession();
		yield* follow("Journal");

		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
			["in the shell", () => shelled(), false],
		]);
	},
);

sessionApps.it(
	"a signed-out visitor sees the sign-in page inside the app's shell",
	[openedAt("/sign-in", undefined, { site: "a start page linking to a journal that reads the diary" })],
	function* ({ heading, shelled }) {
		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["in the shell", () => shelled(), true],
		]);
	},
);

sessionApps.it(
	"a viewer whose read the server refused while the session check still finds them signed in is held on sign-in only there, so going back opens their pages",
	[
		openedAt("/start", "alice", {
			checkAnswers: "only when the story answers",
			site: "a start page linking to a journal that reads the diary",
		}),
	],
	function* ({ follow, goesBack, heading, path, sessionCheckAnswers }) {
		yield* follow("Journal");
		yield* sessionCheckAnswers();

		yield* outcomes([
			["heading on sign-in", () => heading(), "Sign in"],
			["path on sign-in", () => path(), "/sign-in"],
		]);

		yield* goesBack();

		yield* outcomes([
			["heading", () => heading(), "Start"],
			["path", () => path(), "/start"],
		]);
	},
);

for (const [link, path] of [
	["Reports", "/admin/reports"],
	["Ledger", "/ledger"],
	["Vault", "/vault"],
] as const) {
	sessionApps.it(
		`with a shell that loads its data, a viewer who follows the ${link} link to a page they may not open sees the not-found page there`,
		[
			openedAt("/start", "alice", {
				routing: "its own not-found page",
				site: "a shell, a start page and a vault under a layout that loads the count",
			}),
		],
		function* ({ follow, location, shellHeading }) {
			yield* follow(link);

			yield* outcomes([
				["heading in the shell", () => shellHeading(), "Page not found"],
				["location", () => location(), path],
			]);
		},
	);
}

sessionApps.it(
	"a viewer whose grant a session check revokes sees the not-found page where they are",
	[
		openedAt("/vault", "alice, who may read reports", {
			routing: "its own not-found page",
			site: "a shell, a start page and a vault under a layout that loads the count",
		}),
	],
	function* ({ location, sessionCheckFindsGrantsRevoked, shellHeading }) {
		yield* sessionCheckFindsGrantsRevoked();

		yield* outcomes([
			["heading in the shell", () => shellHeading(), "Page not found"],
			["location", () => location(), "/vault"],
		]);
	},
);

sessionApps.it(
	"the app coming back after the server ended alice's session lands on sign-in, with the page to return to",
	[openedAt("/notes", "alice", { checkedBy: "the package's session check" })],
	function* ({ appComesBack, heading, path, returnTo, serverEndsSession }) {
		yield* serverEndsSession();
		yield* outcomes([["heading before the app comes back", () => heading(), "Notes for alice"]]);

		yield* appComesBack();

		yield* outcomes([
			["heading", () => heading(), "Sign in"],
			["path", () => path(), "/sign-in"],
			["return to", () => returnTo(), "/notes"],
		]);
	},
);
