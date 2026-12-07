import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { openedAt, sessionApps } from "#test/session-app/story.tsx";

const SITE = "a marketing home at / and an about page";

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
