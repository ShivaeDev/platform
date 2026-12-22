import { DateTime, Schema } from "effect";
import { Migrator } from "effect/sql";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { definePush } from "#server/definePush.ts";
import { pushMigration } from "#server/pushMigration.ts";

export const PLACEHOLDER = { body: "You have a new reminder", title: "My Notes" };

// Far ahead of the database's own clock, so a deferral the worker computes from story time stays in the future for pg-boss.
export const STORY_START = DateTime.makeUnsafe("2098-01-01T00:00:00Z");

export const Notes = definePush({
	answers: { lifetime: "1 day", schema: Schema.Struct({ noteId: Schema.String }) },
	placeholder: PLACEHOLDER,
});

export const testDatabase = postgresTestUrl("PLATFORM_JOBS_TEST_DATABASE_URL");

export const postgres = makePostgresTestLayer({
	...clientOptions({ maxConnections: 4 }),
	migrations: { loader: Migrator.fromRecord({ "0001_push": pushMigration }), lockTimeout: "5 seconds" },
	url: testDatabase.url,
});
