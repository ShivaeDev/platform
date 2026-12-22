import { Effect, Layer, Option } from "effect";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { catchUp } from "#test/notes/catchUp.ts";
import { openHost } from "#test/notes/openHost.ts";
import { migrations, postgresNotes } from "#test/notes/postgresStore.ts";
import { NoteStore } from "#test/notes/Store.ts";
import { appStoryVerbs, openWorld, STAGES, screensIn } from "#test/notes/story.ts";

const testDatabase = postgresTestUrl("PLATFORM_SQL_TEST_DATABASE_URL");

// The notes app as it runs in production: browsers and phones reach different hosts, and a worker without a host works on the same database.
export const notesOnPostgres = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	*create() {
		const notes = postgresNotes((yield* PostgresTestDatabase).url);
		const host = yield* openHost(notes);
		const { url: phoneUrl } = yield* host.serves();
		const world = yield* openWorld({ ...host, phoneUrl });
		return Object.assign(world, { worker: yield* Layer.build(notes) });
	},
	inspect: screensIn,
	layer: makePostgresTestLayer({ migrations, url: testDatabase.url }),
	name: "a notes app on PostgreSQL",
	runIf: testDatabase,
	stages: STAGES,
	verbs: (world, story) => {
		world.tell = story.tell;
		return {
			...appStoryVerbs(world),
			theWorker: {
				renames: Effect.fnUntraced(function* (id: number, title: string) {
					story.tell(`the worker calls note ${id} ${title}`);
					yield* Effect.gen(function* () {
						const store = yield* NoteStore;
						const { text, version } = Option.getOrThrow(yield* store.read(id, "alice"));
						yield* store.save({ id, owner: "alice", text, title, version });
					}).pipe(Effect.provideContext(world.worker));
					yield* catchUp(world);
				}),
			},
		};
	},
});
