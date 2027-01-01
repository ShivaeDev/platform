import { Effect } from "effect";
import { pgBossSchema } from "@shivaedev/jobs/server/schema.ts";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { appDatabase } from "#appDatabase.ts";
import { appRelease } from "#appRelease.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";

const MODES = { migrate: "migrate", seed: "check", web: "check", worker: "wait" } as const satisfies Record<string, MigrationOptions["mode"]>;

export const describedDatabase = Effect.fnUntraced(function* (
	{ auth, database: { migrationsTable, settings, ...pool }, jobs }: AppDescription,
	{ migrations: { components = [], loader } }: DescribedModules,
	process: keyof typeof MODES,
) {
	const release = jobs.runIn === process ? yield* appRelease : undefined;
	const admin = auth.roles === undefined ? [] : (yield* Effect.promise(() => import("#adminTables.ts"))).adminTables;
	return appDatabase({
		config: clientOptions({ ...pool, applicationName: process }),
		migrations: {
			components: [pgBossSchema(jobs), ...admin, ...components],
			loader,
			mode: MODES[process],
			...(migrationsTable === undefined ? {} : { table: migrationsTable }),
			...(release === undefined ? {} : { release }),
		},
		postgresSettings: settings ?? {},
	});
});
