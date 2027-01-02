import { Effect, Schema } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { ALICE_PASSWORD } from "#test-support/alicePassword.ts";
import { appScreen } from "#test-support/appScreen.ts";
import { postgres } from "#test-support/postgres.ts";
import { uiScreenVerbs } from "#test-support/uiScreenVerbs.ts";

export const deletedAccountNotes = storyKit({
	...postgres,
	*create() {
		const screen = yield* appScreen({ account: { name: "alice", password: ALICE_PASSWORD }, route: "/account" });
		return {
			...screen,
			alice: yield* notesRequests(screen.visitor, screen.host.jobs),
			bob: yield* notesRequests(yield* screen.host.signedIn("bob"), screen.host.jobs),
		};
	},
	inspect: ({ history, view }) => ({ route: history.location.pathname, ...pageState(view.container) }),
	name: "notes of a deleted account",
	stages: [],
	verbs: (engine, story) => {
		const screen = uiScreenVerbs(engine, story.tell);
		return {
			...screen,
			alicesNotes: engine.alice("alice", story.tell),
			bobsNotes: engine.bob("bob", story.tell),
			deletesAccount: Effect.fn("DeletedAccountNotes.deletesAccount")(function* () {
				yield* screen.click({ name: "Delete account", role: "button" });
				yield* screen.enter({ label: "Password" }, ALICE_PASSWORD);
				yield* screen.click({ name: "Delete for good", role: "button" });
				yield* screen.settle();
			}),
			// Nobody can sign in as alice any more, so only the table can show that her note is gone.
			storedTitles: Effect.fn("DeletedAccountNotes.storedTitles")(function* () {
				const rows = yield* readSql(Schema.Struct({ title: Schema.String }))`select title from notes order by title`;
				return rows.map(({ title }) => title);
			}),
		};
	},
});
