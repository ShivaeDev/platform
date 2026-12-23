import { DateTime, Effect } from "effect";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type AppScreen, appScreen } from "#test-support/appScreen.tsx";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const ALICE_PASSWORD = "alice-account-password";

export function accountScreen() {
	return appScreen({ account: { name: "alice", password: ALICE_PASSWORD }, route: "/account" });
}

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
	...postgres,
	clock: Effect.runSync(DateTime.now),
	create: accountScreen,
	inspect: ({ history, view }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "account deletion",
	stages: [],
	verbs: (engine, story) => accountVerbs(engine, story.tell),
});
