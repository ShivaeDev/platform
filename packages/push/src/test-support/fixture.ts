import { DateTime, Schema } from "effect";
import { Migrator } from "effect/sql";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { definePush } from "#server/definePush.ts";
import { pushMigration } from "#server/pushMigration.ts";

export const PLACEHOLDER = { body: "Es gibt eine neue Erinnerung für dich.", title: "My Notes" };

// A send enqueues inside its SQL transaction at PostgreSQL's own time, so the story starts far later for its worker to find those jobs due.
export const STORY_START = DateTime.makeUnsafe("2098-01-01T00:00:00Z");

export const Notes = definePush({
	answers: { schema: Schema.Struct({ noteId: Schema.String }) },
	placeholder: PLACEHOLDER,
});

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");

export const postgres = makePostgresTestLayer({
	...clientOptions({ maxConnections: 4 }),
	migrations: { components: [pgBossSchema()], loader: Migrator.fromRecord({ "0001_push": pushMigration }), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
