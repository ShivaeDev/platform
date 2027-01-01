import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { appliedMigrations } from "#appliedMigrations.ts";
import { MIGRATIONS_TABLE } from "#migration.ts";
import type { PostgresMigrationOptions } from "#migrations.ts";
import { runSchemaComponent } from "#SchemaComponent.ts";
import { tableExists } from "#tableExists.ts";

export interface PendingPostgresMigrations {
	readonly components: readonly { readonly name: string; readonly detail: string }[];
	readonly migrations: readonly { readonly id: number; readonly name: string }[];
}

export const pendingPostgresMigrations = Effect.fn("Sql.pendingPostgresMigrations")(function* <R, E = never>({
	loader,
	components = [],
	table = MIGRATIONS_TABLE,
}: Pick<PostgresMigrationOptions<R, E>, "loader" | "table" | "components">) {
	const sql = yield* SqlClient.SqlClient;
	const expected = yield* loader;
	const applied = expected.length > 0 && (yield* tableExists(sql`${sql(table)}`)) ? yield* appliedMigrations(table) : new Map<number, string>();
	const migrations = expected.flatMap(([id, name]) => (applied.get(id) === name ? [] : [{ id, name }]));
	const pendingComponents: { name: string; detail: string }[] = [];
	for (const { name, pending } of components) {
		const detail = yield* runSchemaComponent(name, pending);
		if (detail !== undefined) {
			pendingComponents.push({ detail, name });
		}
	}
	return { components: pendingComponents, migrations } satisfies PendingPostgresMigrations;
});
