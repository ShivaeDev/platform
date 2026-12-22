import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { migratePostgres } from "#migrations.ts";
import { onPostgres } from "#test/engines.ts";
import { described, loaderOf, type Migration } from "#test/migrationCatalog.ts";
import { migrationEngine } from "#test/migrationEngine.ts";
import { migrationVerbs, type RunOptions } from "#test/migrationVerbs.ts";

export const migrationRuns = storyKit({
	...onPostgres,
	create: migrationEngine,
	inspect: (engine) => ({ bodiesRun: engine.bodiesRun, runs: engine.runs, tables: engine.tables }),
	name: "PostgreSQL migrations",
	stages: ["ledger"],
	verbs: (engine, story) => migrationVerbs(engine, story.tell),
});

export function applied(migrations: readonly Migration[], options: Pick<RunOptions, "release"> = {}) {
	return migrationRuns.trait(
		"ledger",
		`an earlier run applied ${described(migrations)}${options.release === undefined ? "" : ` with release ${options.release}`}`,
		(engine) =>
			migratePostgres({
				...options,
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
