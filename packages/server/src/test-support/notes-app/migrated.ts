import { Effect } from "effect";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { coachingModule } from "#test/notes-app/journal.ts";
import { migrations } from "#test/notes-app/tables.ts";
import { testDatabase } from "#test/postgres.ts";

export const migratedNotes = makePostgresTestLayer({
	migrations: {
		loader: Effect.map(Effect.all([migrations.loader, coachingModule.migrations.loader]), (loaders) => loaders.flat()),
		lockTimeout: "5 seconds",
	},
	url: testDatabase.url,
});
