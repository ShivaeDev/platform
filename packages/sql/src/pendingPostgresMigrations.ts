import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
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
	table = "effect_sql_migrations",
}: Pick<PostgresMigrationOptions<R, E>, "loader" | "table" | "components">) {
	const expected = yield* loader;
	const migrations: { id: number; name: string }[] = [];
	if (expected.length > 0) {
		const sql = yield* SqlClient.SqlClient;
		const applied = (yield* tableExists(sql`${sql(table)}`))
			? yield* sql`select migration_id as id, name from ${sql(table)}`.withoutTransform.pipe(
					Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Schema.Struct({ id: Schema.Int, name: Schema.String })))),
				)
			: [];
		for (const [id, name] of expected) {
			if (!applied.some((row) => row.id === id && row.name === name)) {
				migrations.push({ id, name });
			}
		}
	}
	const pendingComponents: { name: string; detail: string }[] = [];
	for (const { name, pending } of components) {
		const detail = yield* runSchemaComponent(name, pending);
		if (detail !== undefined) {
			pendingComponents.push({ detail, name });
		}
	}
	return { components: pendingComponents, migrations } satisfies PendingPostgresMigrations;
});
