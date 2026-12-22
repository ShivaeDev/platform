import { Effect } from "effect";
import { clientOptions } from "@shivaedev/sql/clientOptions.ts";
import type { AppDescription, DescribedModules } from "#AppDescription.ts";
import { appDatabase } from "#appDatabase.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";

const MODES = { migrate: "migrate", web: "check", worker: "wait" } as const satisfies Record<string, MigrationOptions["mode"]>;
const NO_MIGRATIONS = { loader: Effect.succeed([]) };

export function describedDatabase(
	{ database: { migrationsTable, settings, ...pool } }: AppDescription,
	modules: DescribedModules | undefined,
	process: keyof typeof MODES,
	release: string | undefined,
) {
	return appDatabase({
		config: clientOptions({ ...pool, applicationName: process }),
		migrations: {
			...(modules?.migrations ?? NO_MIGRATIONS),
			mode: MODES[process],
			...(migrationsTable === undefined ? {} : { table: migrationsTable }),
			...(release === undefined ? {} : { release }),
		},
		postgresSettings: settings ?? {},
	});
}
