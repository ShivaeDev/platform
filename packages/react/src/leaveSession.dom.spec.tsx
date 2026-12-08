import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

const SITE = "a marketing home at / and an about page";
const SIGNED_IN_HOME = "a home that needs a session";

for (const history of [undefined, "the browser's own"] as const) {
	const given = history === undefined ? "its own history" : "the browser's history";
	const shown = history === undefined ? {} : { history };

	sessionApps.it(
		`an account deletion lands on / and shows the marketing home, in ${given}`,
		[openedAt("/notes", "alice", { ...shown, site: SITE })],
		function* ({ askToDeleteAccount, deletionAnswers, heading, path, returnTo }) {
			yield* askToDeleteAccount();
			yield* deletionAnswers("deleted");

			yield* outcomes([
				["heading", () => heading(), "Welcome"],
				["path", () => path(), "/"],
				["return to", () => returnTo(), "none"],
			]);
		},
	);

	sessionApps.it(
		`a session check that finds the account deleted before the delete request answers still lands on / with nothing to return to, in ${given}`,
		[openedAt("/notes", "alice", { ...shown, site: SITE })],
		function* ({ askToDeleteAccount, deletionAnswers, heading, path, returnTo, sessionCheckFindsItEnded }) {
			yield* askToDeleteAccount();
			yield* sessionCheckFindsItEnded();

			yield* outcomes([
				["heading before the answer", () => heading(), "Welcome"],
				["path before the answer", () => path(), "/"],
				["return to before the answer", () => returnTo(), "none"],
			]);

			yield* deletionAnswers("deleted");

			yield* outcomes([
				["heading", () => heading(), "Welcome"],
				["path", () => path(), "/"],
				["return to", () => returnTo(), "none"],
			]);
		},
	);

	sessionApps.it(
		`in an app whose home needs a session, a session check that finds the account deleted before the delete request answers lands on sign-in with nothing to return to, in ${given}`,
		[openedAt("/notes", "alice", { ...shown, site: SIGNED_IN_HOME })],
		function* ({ askToDeleteAccount, deletionAnswers, path, returnTo, sessionCheckFindsItEnded }) {
			yield* askToDeleteAccount();
			yield* sessionCheckFindsItEnded();

			yield* outcomes([
				["path before the answer", () => path(), "/sign-in"],
				["return to before the answer", () => returnTo(), "none"],
			]);

			yield* deletionAnswers("deleted");

			yield* outcomes([
				["path", () => path(), "/sign-in"],
				["return to", () => returnTo(), "none"],
			]);
		},
	);

	sessionApps.it(
		`a refused delete request leaves the page unmarked, so a later session expiry there goes to sign-in with the page to return to, in ${given}`,
		[openedAt("/notes", "alice", { ...shown, site: SITE })],
		function* ({ askToDeleteAccount, deletionAnswers, heading, path, returnTo, sessionCheckFindsItEnded }) {
			yield* askToDeleteAccount();
			yield* deletionAnswers("refused");
			expect(yield* heading()).toBe("Notes for alice");

			yield* sessionCheckFindsItEnded();

			yield* outcomes([
				["heading", () => heading(), "Sign in"],
				["path", () => path(), "/sign-in"],
				["return to", () => returnTo(), "/notes"],
			]);
		},
	);
}

sessionApps.it(
	"an account deletion lands on the marketing home with the notice the deletion asked for, outside the shell",
	[openedAt("/notes", "alice", { site: SITE })],
	function* ({ askToDeleteAccount, deletionAnswers, heading, notices, path, shelled }) {
		yield* askToDeleteAccount();
		yield* deletionAnswers("deleted");

		yield* outcomes([
			["heading", () => heading(), "Welcome"],
			["path", () => path(), "/"],
			["shelled", () => shelled(), false],
			["notices", () => notices(), ["Your account was deleted."]],
		]);
	},
);

sessionApps.it(
	"an account deletion lands on sign-in with the notice the deletion asked for",
	[openedAt("/notes", "alice", { site: SIGNED_IN_HOME })],
	function* ({ askToDeleteAccount, deletionAnswers, notices, path }) {
		yield* askToDeleteAccount();
		expect(yield* notices()).toStrictEqual([]);

		yield* deletionAnswers("deleted");

		yield* outcomes([
			["path", () => path(), "/sign-in"],
			["notices", () => notices(), ["Your account was deleted."]],
		]);
	},
);

sessionApps.it(
	"a session check that finds the account deleted before the delete request answers shows the deletion's notice on sign-in once",
	[openedAt("/notes", "alice", { site: SIGNED_IN_HOME })],
	function* ({ askToDeleteAccount, deletionAnswers, notices, sessionCheckFindsItEnded }) {
		yield* askToDeleteAccount();
		yield* sessionCheckFindsItEnded();
		expect(yield* notices()).toStrictEqual(["Your account was deleted."]);

		yield* deletionAnswers("deleted");

		expect(yield* notices()).toStrictEqual(["Your account was deleted."]);
	},
);

sessionApps.it(
	"a refused delete request drops its notice, so a later session expiry lands on sign-in without it",
	[openedAt("/notes", "alice", { site: SIGNED_IN_HOME })],
	function* ({ askToDeleteAccount, deletionAnswers, notices, path, sessionCheckFindsItEnded }) {
		yield* askToDeleteAccount();
		yield* deletionAnswers("refused");
		yield* sessionCheckFindsItEnded();

		yield* outcomes([
			["path", () => path(), "/sign-in"],
			["notices", () => notices(), []],
		]);
	},
);

sessionApps.it(
	"a sign-out while a delete request is still answering lands on sign-in without the deletion's notice",
	[openedAt("/notes", "alice", { site: SIGNED_IN_HOME })],
	function* ({ askToDeleteAccount, notices, path, signOut, signOutSucceeds }) {
		yield* askToDeleteAccount();
		yield* signOut();
		yield* signOutSucceeds();

		yield* outcomes([
			["path", () => path(), "/sign-in"],
			["notices", () => notices(), []],
		]);
	},
);
