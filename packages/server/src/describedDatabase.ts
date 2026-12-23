import { Effect } from "effect";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { appDatabase } from "#appDatabase.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";

const MODES = { migrate: "migrate", web: "check", worker: "wait" } as const satisfies Record<string, MigrationOptions["mode"]>;
const NO_MIGRATIONS: DescribedModules["migrations"] = { loader: Effect.succeed([]) };

export const describedDatabase = Effect.fnUntraced(function* (
	{ database: { migrationsTable, settings, ...pool }, jobs }: AppDescription,
	modules: DescribedModules | undefined,
	process: keyof typeof MODES,
	release: string | undefined,
) {
	const { components = [], loader } = modules?.migrations ?? NO_MIGRATIONS;
	const listed = jobs === undefined ? undefined : components.find(({ name }) => name.startsWith("pg-boss:"));
	if (listed !== undefined) {
		return yield* Effect.die(
			`A module lists pgBossSchema() for ${listed.name}. Delete it: the app's description brings these tables, in the schema that jobs.schema names`,
		);
	}
	const tables = jobs === undefined ? [] : [(yield* Effect.promise(() => import("@shivaedev/jobs/server/schema.ts"))).pgBossSchema(jobs)];
	return appDatabase({
		config: clientOptions({ ...pool, applicationName: process }),
		migrations: {
			components: [...tables, ...components],
			loader,
			mode: MODES[process],
			...(migrationsTable === undefined ? {} : { table: migrationsTable }),
			...(release === undefined ? {} : { release }),
		},
		postgresSettings: settings ?? {},
	});
});
