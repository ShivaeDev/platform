import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { marketingSite, openedAt } from "#test-support/marketingSite.tsx";

const HOME = "[Placeholder] Your app";

for (const history of ["its own history", "the browser's history"] as const) {
	marketingSite.it(
		`a signed-out visitor at / sees the marketing home in its own layout, in ${history}`,
		[openedAt("/", undefined, history)],
		function* ({ heading, layout, path, settle }) {
			yield* settle();
			yield* outcomes([
				["page", heading, HOME],
				["layout", layout, "the marketing layout"],
				["path", path, "/"],
			]);
		},
	);

	marketingSite.it(
		`alice at / sees the app's own home in its shell, in ${history}`,
		[openedAt("/", "alice", history)],
		function* ({ heading, layout, settle }) {
			yield* settle();
			yield* outcomes([
				["page", heading, "Your app"],
				["layout", layout, "the app's shell"],
			]);
		},
	);

	for (const viewer of [undefined, "alice"] as const) {
		marketingSite.it(
			`the About page is open to ${viewer ?? "a signed-out visitor"} in the marketing layout, in ${history}`,
			[openedAt("/about", viewer, history)],
			function* ({ heading, layout, settle }) {
				yield* settle();
				yield* outcomes([
					["page", heading, "About"],
					["layout", layout, "the marketing layout"],
				]);
			},
		);
	}

	marketingSite.it(
		`a signed-out visitor to the account page goes to sign-in with it to return to, in ${history}`,
		[openedAt("/account", undefined, history)],
		function* ({ heading, path, returnTo, settle }) {
			yield* settle();
			yield* outcomes([
				["page", heading, "Sign in"],
				["path", path, "/sign-in"],
				["return to", returnTo, "/account"],
			]);
		},
	);

	marketingSite.it(
		`alice signs out and lands on the marketing home, in ${history}`,
		[openedAt("/", "alice", history)],
		function* ({ heading, layout, path, settle, signsOut }) {
			yield* settle();
			yield* signsOut();

			yield* outcomes([
				["page", heading, HOME],
				["layout", layout, "the marketing layout"],
				["path", path, "/"],
			]);
		},
	);
}
