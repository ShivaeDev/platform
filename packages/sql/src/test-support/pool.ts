import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { onPostgres } from "#test/engines.ts";

export const pool = storyKit({
	...onPostgres,
	create: () =>
		Effect.gen(function* () {
			return { recorder: yield* spanRecorder, sql: yield* SqlClient.SqlClient };
		}),
	name: "client",
	stages: [],
	verbs: ({ recorder, sql }, story) => ({
		databaseAskedAndTraced: () =>
			Effect.gen(function* () {
				story.tell("a traced query asks PostgreSQL for the name of its database");
				const [row] = yield* sql<{ readonly name: string }>`select current_database() as name`.pipe(Effect.withTracer(recorder.tracer));
				return { asked: row?.name, traced: recorder.spans.map((span) => span.attributes.get("db.namespace")) };
			}),
	}),
});
