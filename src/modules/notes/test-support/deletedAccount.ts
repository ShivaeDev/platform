import { DateTime, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesRequests } from "#modules/notes/test-support/requests.ts";
import { accountScreen, accountVerbs } from "#test-support/accountDeletion.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";
import { signedInVisitor } from "#test-support/signedInVisitor.ts";

export const deletedAccountNotes = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const screen = yield* accountScreen();
		return {
			...screen,
			alice: yield* notesRequests(screen.visitor),
			bob: yield* notesRequests(yield* signedInVisitor(screen.host, "bob")),
		};
	},
	inspect: ({ history, view }) => ({ route: history.location.pathname, text: view.container.textContent }),
	layer: postgres,
	name: "notes of a deleted account",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => ({
		...accountVerbs(engine, story.tell),
		alicesNotes: engine.alice("alice", story.tell),
		bobsNotes: engine.bob("bob", story.tell),
		// Nobody can sign in as alice any more, so only the table can show that her note is gone.
		storedTitles: Effect.fn("DeletedAccountNotes.storedTitles")(function* () {
			const sql = yield* SqlClient.SqlClient;
			const rows = yield* sql<{ readonly title: string }>`select title from notes order by title`;
			return rows.map(({ title }) => title);
		}),
	}),
});
