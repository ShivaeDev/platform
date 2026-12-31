import { Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import type { Fragment } from "effect/sql/Statement";
import { aggregateColumn } from "#aggregateColumn.ts";
import type { Aggregate } from "#aggregateQuery.ts";
import { makeQueryClauses } from "#makeQueryClauses.ts";
import type { RecordRead } from "#recordRepositoryRead.ts";
import { type FindManyFilter, makeFilter } from "#repositoryFilter.ts";
import { unexpectedKey } from "#unexpectedKey.ts";

interface AggregateOptions {
	readonly recordRead: RecordRead;
	readonly tableName: string;
}

interface AggregateQuery {
	readonly aggregates: Readonly<Record<string, object>>;
	readonly groupBy: readonly string[];
	readonly limit?: number;
	readonly orderBy?: readonly { readonly field: string; readonly direction: "asc" | "desc" }[];
	readonly where?: FindManyFilter<Model.Any>;
}

export function makeAggregate<TModel extends Model.Any>(
	model: TModel,
	options: AggregateOptions,
): Effect.Effect<Aggregate<TModel>, never, SqlClient.SqlClient>;
export function makeAggregate(model: Model.Any, options: AggregateOptions): Effect.Effect<unknown, never, SqlClient.SqlClient> {
	return build(model, options);
}

const build = Effect.fnUntraced(function* (model: Model.Any, { recordRead, tableName }: AggregateOptions) {
	const sql = yield* SqlClient.SqlClient;
	const { fieldAt, rowsOf } = yield* makeFilter(model);
	const selectAggregate = yield* aggregateColumn(fieldAt);
	return Effect.fnUntraced(
		function* (query: AggregateQuery) {
			const groups = yield* Schema.decodeUnknownEffect(Schema.NonEmptyArray(Schema.String))(query.groupBy);
			const fields = new Map<string, Schema.Constraint>();
			const columns: Fragment[] = [];
			for (const key of groups) {
				fields.set(key, yield* fieldAt(key));
				columns.push(sql`${sql(key)}`);
			}
			for (const [name, expression] of Object.entries(query.aggregates)) {
				const selected = yield* selectAggregate(name, expression);
				columns.push(selected.column);
				fields.set(name, selected.schema);
			}
			const Result = Schema.Struct(Object.fromEntries(fields));
			const clauses = yield* makeQueryClauses((key) =>
				fields.has(key) ? Effect.succeed(fields.get(key)) : Effect.fail(unexpectedKey(Result.ast, key)),
			).pipe(Effect.provideService(SqlClient.SqlClient, sql));
			const predicate = yield* rowsOf(query.where);
			const order = yield* clauses.orderClause(query.orderBy);
			const limit = yield* clauses.limitClause(query.limit);
			yield* recordRead(query.where);
			const partitions = sql.csv(groups.map((key) => sql`${sql(key)}`));
			const rows = yield* sql`select ${sql.csv(columns)} from ${sql(tableName)} where ${predicate} group by ${partitions} ${order} ${limit}`;
			return yield* Schema.decodeUnknownEffect(Schema.Array(Result))(rows);
		},
		Effect.withSpan(`${tableName}.aggregate`),
	);
});
