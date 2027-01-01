import { Effect, Schema } from "effect";
import { readSql } from "@shivaedev/sql/readSql.ts";

const ForeignKeyColumn = Schema.Struct({
	alwaysBinds: Schema.Boolean,
	column: Schema.String,
	onDelete: Schema.String,
	refusesNull: Schema.Boolean,
	schema: Schema.String,
	table: Schema.String,
	target: Schema.Struct({ column: Schema.String, schema: Schema.String, table: Schema.String }),
});

export type ForeignKeyColumn = typeof ForeignKeyColumn.Type;

// One row per column pair, so a composite key such as (id, owner_id) shows which column points at a person. A null in one column of such
// a key lifts it for the whole row, so it always binds only when its other columns refuse null.
export const foreignKeys = Effect.fn("Identity.foreignKeys")(function* () {
	return yield* readSql(ForeignKeyColumn)`
		select source_schema.nspname as schema, source.relname as table, source_column.attname as column,
			fk.confdeltype::text as "onDelete", source_column.attnotnull as "refusesNull",
			not exists (
				select from pg_catalog.pg_attribute other
				where other.attrelid = fk.conrelid and other.attnum = any(fk.conkey) and other.attnum <> pair.source_key and not other.attnotnull
			) as "alwaysBinds",
			json_build_object('schema', target_schema.nspname, 'table', target.relname, 'column', target_column.attname) as target
		from pg_catalog.pg_constraint fk
		cross join lateral unnest(fk.conkey, fk.confkey) as pair(source_key, target_key)
		join pg_catalog.pg_class source on source.oid = fk.conrelid
		join pg_catalog.pg_namespace source_schema on source_schema.oid = source.relnamespace
		join pg_catalog.pg_attribute source_column on source_column.attrelid = source.oid and source_column.attnum = pair.source_key
		join pg_catalog.pg_class target on target.oid = fk.confrelid
		join pg_catalog.pg_namespace target_schema on target_schema.oid = target.relnamespace
		join pg_catalog.pg_attribute target_column on target_column.attrelid = target.oid and target_column.attnum = pair.target_key
		where fk.contype = 'f'
		order by schema, "table", "column"`;
});
