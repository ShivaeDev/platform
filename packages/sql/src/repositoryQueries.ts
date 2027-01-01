import { Array, Effect, type Option, Schema, Struct } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import type * as Statement from "effect/sql/Statement";
import type { Aggregate } from "#aggregateQuery.ts";
import { heldRow } from "#heldRow.ts";
import { latestPerGroup as makeLatestPerGroup } from "#latestPerGroup.ts";
import { makeAggregate } from "#makeAggregate.ts";
import { makeQueryClauses } from "#makeQueryClauses.ts";
import type { Key, Row } from "#Row.ts";
import type { RecordRead } from "#recordRepositoryRead.ts";
import type { FindMany, FindOne, LatestPerGroup } from "#repository.ts";
import { makeFilter } from "#repositoryFilter.ts";
import type { Asked, Where } from "#WhoseRows.ts";

const CountResult = Schema.Tuple([Schema.Struct({ count: Schema.Number })]);

export interface Queries<TModel extends Model.Any> {
	aggregate: Aggregate<TModel>;
	count: (
		...query: Asked<TModel, Where<TModel>>
	) => Effect.Effect<number, SqlError | Schema.SchemaError, TModel["fields"][Key<TModel>]["EncodingServices"]>;
	findMany: <TKey extends Key<TModel> = Key<TModel>>(
		...query: Asked<TModel, FindMany<TModel, TKey>>
	) => Effect.Effect<
		Pick<Row<TModel>, TKey>[],
		SqlError | Schema.SchemaError,
		TModel["fields"][Key<TModel>]["EncodingServices"] | TModel["fields"][TKey]["DecodingServices"]
	>;
	findOne: <TKey extends Key<TModel> = Key<TModel>>(
		...query: Asked<TModel, FindOne<TModel, TKey>>
	) => Effect.Effect<
		Option.Option<Pick<Row<TModel>, TKey>>,
		SqlError | Schema.SchemaError,
		TModel["fields"][Key<TModel>]["EncodingServices"] | TModel["fields"][TKey]["DecodingServices"]
	>;
	latestPerGroup: (
		query: LatestPerGroup<TModel>,
	) => Effect.Effect<
		Row<TModel>[],
		SqlError | Schema.SchemaError,
		TModel["fields"][Key<TModel>]["EncodingServices"] | TModel["fields"][Key<TModel>]["DecodingServices"]
	>;
}

interface QueryOptions {
	readonly recordRead: RecordRead;
	readonly tableName: string;
}

export function makeQueries<TModel extends Model.Any>(
	model: TModel,
	options: QueryOptions,
): Effect.Effect<Queries<TModel>, never, SqlClient.SqlClient>;
export function makeQueries(model: Model.Any, options: QueryOptions): Effect.Effect<unknown, never, SqlClient.SqlClient> {
	return build(model, options);
}

type AnyFindMany = FindMany<Model.Any, string>;

const build = Effect.fnUntraced(function* (model: Model.Any, options: QueryOptions) {
	const sql = yield* SqlClient.SqlClient;
	const { recordRead, tableName } = options;
	const { fieldAt, rowsOf } = yield* makeFilter(model);
	const readLatest = yield* makeLatestPerGroup(model, tableName);
	const { decodeLimit, orderClause, limitClause } = yield* makeQueryClauses(fieldAt);
	const count = Effect.fnUntraced(
		function* (query: Pick<AnyFindMany, "where"> = {}) {
			const predicate = yield* rowsOf(query.where);
			yield* recordRead(query.where);
			const rows = yield* sql`select cast(count(*) as double precision) as count from ${sql(tableName)} where ${predicate}`;
			const [result] = yield* Schema.decodeUnknownEffect(CountResult)(rows);
			return result.count;
		},
		Effect.withSpan(`${tableName}.count`),
	);
	const held = yield* heldRow;
	const rowsFor = Effect.fnUntraced(function* (query: AnyFindMany, lock: Statement.Fragment = sql``) {
		const keys = query.select ?? Object.keys(model.fields);
		yield* Effect.forEach(keys, fieldAt);
		const predicate = yield* rowsOf(query.where);
		const order = yield* orderClause(query.orderBy);
		const limit = yield* limitClause(query.limit);
		yield* recordRead(query.where);
		const columns = sql.csv(keys.map((column) => sql`${sql(column)}`));
		const rows = yield* sql`select ${columns} from ${sql(tableName)} where ${predicate} ${order} ${limit} ${lock}`;
		return yield* Schema.decodeUnknownEffect(Schema.Array(Schema.Struct(Struct.pick(model.fields, keys))))(rows);
	});
	const latestPerGroup = Effect.fnUntraced(
		function* (query: LatestPerGroup<Model.Any>) {
			const order = yield* orderClause(query.orderBy);
			const rowLimit = yield* decodeLimit(query.limit);
			yield* recordRead(query.where);
			return yield* readLatest(query, order, rowLimit);
		},
		Effect.withSpan(`${tableName}.latestPerGroup`),
	);
	return {
		aggregate: yield* makeAggregate(model, options),
		count,
		findMany: (query: AnyFindMany = {}) => rowsFor(query).pipe(Effect.withSpan(`${tableName}.findMany`)),
		findOne: (query: AnyFindMany = {}) =>
			held.pipe(
				Effect.flatMap((lock) => rowsFor({ ...query, limit: 1 }, lock)),
				Effect.map(Array.head),
				Effect.withSpan(`${tableName}.findOne`),
			),
		latestPerGroup,
	};
});
