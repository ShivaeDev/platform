import { DateTime, Effect, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { notesHttp } from "#modules/notes/test-support/http.ts";
import { AppAuth } from "#server/AppAuth.ts";
import { accountScreen, accountVerbs } from "#test-support/accountDeletion.ts";
import { startHost } from "#test-support/host.ts";
import { postgres, testDatabase } from "#test-support/postgres.ts";

const NoteRow = Schema.Struct({ title: Schema.String, userId: Schema.String });

export const deletedAccountNotes = storyKit({
	around: withIsolatedDatabase,
	clock: Effect.runSync(DateTime.now),
	*create() {
		const host = yield* startHost();
		const alice = yield* mintUser(AppAuth, host, "alice");
		const bob = yield* mintUser(AppAuth, host, "bob");
		for (const [title, account] of [
			["Alice's note", alice],
			["Bob's note", bob],
		] as const) {
			const notes = yield* notesHttp(host.baseUrl, account.headers.get("cookie") ?? "", host.origin);
			yield* notes["notes.create"]({ title });
		}
		return { ...(yield* accountScreen(host, alice)), bob };
	},
	inspect: ({ history, view }) => ({ route: history.location.pathname, text: view.container.ownerDocument.body.textContent }),
	layer: postgres,
	name: "notes of a deleted account",
	runIf: testDatabase,
	stages: [],
	verbs: (engine, story) => ({
		...accountVerbs(engine, story.tell),
		storedNoteOwners: Effect.fn("DeletedAccountNotesStory.storedNoteOwners")(function* () {
			const sql = yield* SqlClient.SqlClient;
			const rows = yield* SqlSchema.findAll({
				execute: () => sql`select title, user_id from notes order by title`,
				Request: Schema.Void,
				Result: NoteRow,
			})(undefined);
			const names = new Map([
				[engine.account.user.id, "alice"],
				[engine.bob.user.id, "bob"],
			]);
			return rows.map(({ title, userId }) => `${title} of ${names.get(userId) ?? userId}`);
		}),
	}),
});
