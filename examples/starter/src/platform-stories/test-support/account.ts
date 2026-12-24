import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ALICE_PASSWORD } from "#test-support/alicePassword.ts";
import { appScreen } from "#test-support/appScreen.tsx";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const account = storyKit({
	...postgres,
	create: () => appScreen({ account: { name: "alice", password: ALICE_PASSWORD }, route: "/account" }),
	inspect: ({ history, view }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "account",
	stages: [],
	verbs: (engine, story) => uiScreenVerbs(engine, story.tell),
});
