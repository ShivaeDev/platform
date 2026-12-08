import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

sessionApps.it(
	"a viewer whose session the server ended lands once on the guest-only sign-in page at their next click, with the page to return to",
	[
		openedAt("/start", "alice", {
			checkAnswers: "only when the story answers",
			routing: "a sign-in page at /join for signed-out visitors only",
			site: "a start page linking to a journal that reads the diary",
		}),
	],
	function* ({ follow, heading, path, returnTo, serverEndsSession, sessionCheckAnswers, visits }) {
		yield* serverEndsSession();
		yield* follow("Journal");

		yield* sessionCheckAnswers();

		yield* outcomes([
			["heading", () => heading(), "Join"],
			["path", () => path(), "/join"],
			["return to", () => returnTo(), "/journal"],
			["visits", () => visits(), ["/journal", "/join"]],
		]);
	},
);

for (const [link, path] of [
	["Reports", "/admin/reports"],
	["Ledger", "/ledger"],
	["Vault", "/vault"],
] as const) {
	sessionApps.it(
		`with refused routes hidden and a shell that loads its data, a viewer who follows the ${link} link to a page they may not open sees the not-found page there`,
		[
			openedAt("/start", "alice", {
				routing: "refused routes hidden behind its not-found page",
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
	"with refused routes hidden, a viewer whose grant a session check revokes sees the not-found page where they are",
	[
		openedAt("/vault", "alice, who may read reports", {
			routing: "refused routes hidden behind its not-found page",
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
