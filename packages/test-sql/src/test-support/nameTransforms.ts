import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { Migrator, SqlClient } from "effect/sql";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makePostgresTestLayer } from "#server/postgres.ts";
import { withIsolatedDatabase } from "#server/withIsolatedDatabase.ts";
import { adminUrl, testDatabase } from "#test/postgres.ts";

class NamedRow extends Model.Class<NamedRow>("NamedRow")({ id: Schema.Int, runId: Schema.String }) {}

const databaseLayer = makePostgresTestLayer(
	clientOptions(
		{
			fixtures: Effect.flatMap(SqlClient.SqlClient, (sql) => sql`insert into named_rows ${sql.insert({ id: 1, runId: "seed" })}`),
			migrations: {
				loader: Migrator.fromRecord({
					"1_named_rows": Effect.gen(function* () {
						const sql = yield* SqlClient.SqlClient;
						yield* sql`create table named_rows (id integer primary key, run_id text not null)`;
					}),
				}),
				lockTimeout: "5 seconds" as const,
			},
			url: adminUrl,
		},
		{ snakeCase: true },
	),
);

export const nameTransforms = storyKit({
	around: withIsolatedDatabase,
	clock: "test",
	create: () => Effect.void,
	layer: databaseLayer,
	name: "test client SQL names",
	runIf: testDatabase,
	stages: [],
	verbs: (_engine, story) => ({
		rowsOfRun: (runId: string) => {
			story.tell(`the app's repository finds the rows of the run ${runId}`);
			return Effect.gen(function* () {
				const rows = yield* makeRepository(NamedRow, { idColumn: "id", spanPrefix: "NamedRow", tableName: "named_rows" });
				return yield* rows.findMany({ where: { runId } });
			});
		},
	}),
});
