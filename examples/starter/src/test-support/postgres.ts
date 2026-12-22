import { Effect, Redacted } from "effect";
import { migrateApp } from "@shivaedev/server/migrateApp.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { postgresTestUrl } from "@shivaedev/test-sql/server/adapters/postgresTestUrl.ts";
import { makePostgresTestLayer } from "@shivaedev/test-sql/server/postgres.ts";
import { app } from "#server/app.ts";
import { environment } from "#test-support/testApp.ts";

export const testDatabase = postgresTestUrl("TEST_DATABASE_URL");

export const postgres = makePostgresTestLayer({
	...clientOptions({ url: testDatabase.url }),
	initialize: (templateUrl) => migrateApp(app).pipe(Effect.provide(environment({ "DATABASE_URL": Redacted.value(templateUrl) }))),
});
