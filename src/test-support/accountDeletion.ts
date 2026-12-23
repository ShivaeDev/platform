import { DateTime, Effect } from "effect";
import { storyAuth } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { type AppScreen, appScreen } from "#test-support/appScreen.tsx";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const ALICE_PASSWORD = "alice-account-password";
// A precomputed hash keeps the password check real without hashing in each story's setup.
const ALICE_PASSWORD_HASH =
	"b8fed1eda938eae61920f282ee3ca4b2:f8b318084670970f9fa3b3be313ac557de80a4cfc6592ff4b498eef7ef2d5b0cdad944a5599824f2cb11d44c3c319d6680cec904698434bb6bea123692b8a620";

export const accountScreen = Effect.fn("AccountStory.accountScreen")(function* () {
	const screen = yield* appScreen({ account: { name: "alice" }, route: "/account" });
	const auth = yield* storyAuth(AppAuth, screen.host);
	const { id } = screen.visitor.user;
	yield* Effect.promise(async () =>
		(await auth.$context).internalAdapter.createAccount({
			accountId: id,
			password: ALICE_PASSWORD_HASH,
			providerId: "credential",
			userId: id,
		}),
	);
	return screen;
});

export function accountVerbs(engine: AppScreen, tell: (line: string) => void) {
	const screen = uiScreenVerbs(engine, tell);
	return {
		...screen,
		deletesAccount: Effect.fn("AccountStory.deletesAccount")(function* (password: string) {
			yield* screen.click({ name: "Delete account", role: "button" });
			yield* screen.enter({ label: "Password" }, password);
			yield* screen.click({ name: "Delete my account", role: "button" });
			yield* screen.settle();
		}),
	};
}

export const accountDeletion = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	create: accountScreen,
	inspect: ({ history, view }) => ({ route: history.location.pathname, text: view.container.textContent }),
	layer: postgres,
	name: "account deletion",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => accountVerbs(engine, story.tell),
});
