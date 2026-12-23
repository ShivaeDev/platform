import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { migratePostgres } from "#migrations.ts";
import { onPostgres } from "#test/engines.ts";
import { described, loaderOf, type Migration } from "#test/migrationCatalog.ts";
import { migrationEngine } from "#test/migrationEngine.ts";
import { migrationVerbs } from "#test/migrationVerbs.ts";

export const migrationRuns = storyKit({
	...onPostgres,
	create: migrationEngine,
	inspect: (engine) => ({ bodiesRun: engine.bodiesRun, runs: engine.runs, tables: engine.tables }),
	name: "PostgreSQL migrations",
	stages: ["ledger"],
	verbs: (engine, story) => migrationVerbs(engine, story.tell),
});

export function applied(migrations: readonly Migration[]) {
	return migrationRuns.trait("ledger", `an earlier run applied ${described(migrations)}`, (engine) =>
		migratePostgres({
			loader: loaderOf(engine, migrations),
			lockTimeout: "5 seconds",
			table: engine.tables.ledger,
		}).pipe(
			Effect.andThen(
				Effect.sync(() => {
					engine.bodiesRun.length = 0;
				}),
			),
		),
	);
}
