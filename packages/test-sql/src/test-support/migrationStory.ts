import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { readPostgresRelease } from "@shivaedev/sql/postgresRelease.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { migrationSteps } from "#server/migrationSteps.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { withTestTransaction } from "#server/withTestTransaction.ts";
import { migrations } from "#test/migrations.ts";
import { attempt } from "#test/outcome.ts";
import { adminUrl, testDatabase } from "#test/postgres.ts";
import { tableNames } from "#test/tableNames.ts";

export const app = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () => migrationSteps(migrations),
	layer: makePostgresTestLayer({ migrations, prepare: false, url: adminUrl }),
	name: "migrated app",
	runIf: testDatabase,
	stages: ["schema", "data"],
	verbs: (steps, story) => ({
		acquireStepsInRollbackTest: () => {
			story.tell("a rollback test prepares migration steps");
			return attempt(withTestTransaction(migrationSteps(migrations)));
		},
		appliedMigrations: () => {
			story.tell("the story reads the migration ledger");
			return Effect.flatMap(SqlClient.SqlClient, (sql) =>
				Effect.map(sql<{ id: number }>`select migration_id as id from ${sql(migrations.table)} order by migration_id`, (rows) =>
					rows.map(({ id }) => id),
				),
			);
		},
		emailAddresses: () => {
			story.tell("the story reads the email addresses");
			return Effect.flatMap(
				SqlClient.SqlClient,
				(sql) => sql<{ address: string; contactId: number }>`select contact_id as "contactId", address from emails order by contact_id`,
			);
		},
		migrateInRollbackTest: () => {
			story.tell("a rollback test migrates with steps from outside");
			return attempt(withTestTransaction(steps.migrateToLatest));
		},
		migrateTo: (target: string | number) => {
			story.tell(`the steps migrate to ${target}`);
			return attempt(steps.migrateTo(target));
		},
		migrateToLatest: () => {
			story.tell("the steps migrate to the latest migration");
			return steps.migrateToLatest;
		},
		recordedRelease: () => {
			story.tell("the story reads the recorded release");
			return Effect.map(readPostgresRelease(migrations.table), (release) => release?.release ?? "none");
		},
		tables: () => {
			story.tell("the story reads the tables and views");
			return tableNames;
		},
	}),
});

export function migratedTo(target: string) {
	return app.trait("schema", `the database is migrated to ${target}`, (steps) => steps.migrateTo(target));
}

export const contactsWithEmail = app.trait("data", "Alice and Bob are contacts with an email address", () =>
	Effect.flatMap(SqlClient.SqlClient, (sql) =>
		Effect.asVoid(sql`insert into contacts (id, email) values (1, 'alice@example.test'), (2, 'bob@example.test')`),
	),
);
