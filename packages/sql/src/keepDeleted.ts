import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { withDeleted } from "#deletedRows.ts";
import { readSql } from "#readSql.ts";
import { tableExists } from "#tableExists.ts";

const Blocking = Schema.Struct({ child: Schema.String });
const UniqueIndex = Schema.Struct({
	constraint: Schema.NullOr(Schema.String),
	definition: Schema.String,
	exclusion: Schema.NullOr(Schema.String),
	hasCondition: Schema.Boolean,
	index: Schema.String,
	moves: Schema.Boolean,
});

function amongKept(exclusion: string, hasCondition: boolean) {
	return hasCondition ? `${exclusion.slice(0, -1)} and deleted_at is null)` : `${exclusion} where (deleted_at is null)`;
}

// The table's own name then shows only what nobody deleted, so SQL that knows nothing of deleted rows leaves them out too.
export const keepDeleted = Effect.fn("Sql.keepDeleted")(function* (table: string) {
	const sql = yield* SqlClient.SqlClient;
	const every = sql`${sql(withDeleted(table))}`;
	const [quoted] = every.compile();
	if (!(yield* tableExists(every))) {
		yield* sql`alter table ${sql(table)} rename to ${sql(withDeleted(table).split(".").at(-1) ?? "")}`;
		yield* sql`alter table ${every} add column deleted_at timestamptz`;
	}
	const [blocking] = yield* readSql(Blocking)`
		select conrelid::regclass::text as child from pg_constraint
		where confrelid = to_regclass(${quoted}) and contype = 'f' and confdeltype in ('a', 'r')`;
	if (blocking !== undefined) {
		return yield* Effect.die(
			new Error(`${blocking.child} refers to ${table} without on delete cascade or set null, so a deleted row could never be erased for good`),
		);
	}
	// A deleted row must not hold on to its name or its days. An index that contains the primary key can stay: no two rows share one.
	const unique = yield* readSql(UniqueIndex)`
		select index.indexrelid::regclass::text as index, pg_get_indexdef(index.indexrelid) as definition,
			index.indpred is not null as "hasCondition", quote_ident(rule.conname) as constraint,
			case rule.contype when 'x' then pg_get_constraintdef(rule.oid) end as exclusion,
			index.indimmediate and (rule.contype = 'x' or not index.indisexclusion) as moves
		from pg_index index
		join pg_index primary_key on primary_key.indrelid = index.indrelid and primary_key.indisprimary
		left join pg_constraint rule on rule.conindid = index.indexrelid and rule.conrelid = index.indrelid and rule.contype in ('u', 'x')
		where index.indrelid = to_regclass(${quoted}) and (index.indisunique or index.indisexclusion)
			and not (index.indkey::int2[])[:index.indnkeyatts - 1] @> primary_key.indkey::int2[]
			and coalesce(pg_get_expr(index.indpred, index.indrelid), '') not like '%deleted_at IS NULL%'`;
	for (const { constraint, definition, exclusion, hasCondition, index, moves } of unique) {
		if (!moves) {
			return yield* Effect.die(
				new Error(
					`${index} is deferrable or without overlaps, so a deleted row would still count for it. Write it as a plain unique or exclude constraint, and ${table} can keep deleted rows`,
				),
			);
		}
		yield* constraint === null ? sql`drop index ${sql.literal(index)}` : sql`alter table ${every} drop constraint ${sql.literal(constraint)}`;
		yield* exclusion === null
			? sql.unsafe(`${definition} ${hasCondition ? "and" : "where"} (deleted_at is null)`)
			: sql`alter table ${every} add constraint ${sql.literal(constraint ?? index)} ${sql.literal(amongKept(exclusion, hasCondition))}`;
	}
	yield* sql`create or replace view ${sql(table)} as select * from ${every} where deleted_at is null`;
});
