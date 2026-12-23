import { Effect } from "effect";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { appDatabase } from "#appDatabase.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";

const MODES = { migrate: "migrate", web: "check", worker: "wait" } as const satisfies Record<string, MigrationOptions["mode"]>;
const NO_MIGRATIONS: DescribedModules["migrations"] = { loader: Effect.succeed([]) };

export const describedDatabase = Effect.fnUntraced(function* (
	{ auth, database: { migrationsTable, settings, ...pool }, jobs }: AppDescription,
	modules: DescribedModules | undefined,
	process: keyof typeof MODES,
	release: string | undefined,
) {
	const { components = [], loader } = modules?.migrations ?? NO_MIGRATIONS;
	const tables = jobs === undefined ? [] : [(yield* Effect.promise(() => import("@shivaedev/jobs/server/schema.ts"))).pgBossSchema(jobs)];
	const errors = auth?.roles === undefined ? [] : [(yield* Effect.promise(() => import("@shivaedev/admin/server/appErrorsTable.ts"))).appErrorsTable];
	return appDatabase({
		config: clientOptions({ ...pool, applicationName: process }),
		migrations: {
			components: [...tables, ...errors, ...components],
			loader,
			mode: MODES[process],
			...(migrationsTable === undefined ? {} : { table: migrationsTable }),
			...(release === undefined ? {} : { release }),
		},
		postgresSettings: settings ?? {},
	});
});
