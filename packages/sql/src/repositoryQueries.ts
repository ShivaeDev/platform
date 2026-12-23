import { Array, Effect, type Option, Schema } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import type { Aggregate } from "#aggregateQuery.ts";
import { latestPerGroup as makeLatestPerGroup } from "#latestPerGroup.ts";
import { makeAggregate } from "#makeAggregate.ts";
import { makeQueryClauses } from "#makeQueryClauses.ts";
import type { RecordRead } from "#recordRepositoryRead.ts";
import type { FindMany, FindOne, LatestPerGroup } from "#repository.ts";
import { makeFilter } from "#repositoryFilter.ts";

type Key<TModel extends Model.Any> = Extract<keyof TModel["fields"] & keyof Row<TModel>, string>;
type Row<TModel extends Model.Any> = Schema.Struct.Type<TModel["fields"]>;

const CountResult = Schema.Tuple([Schema.Struct({ count: Schema.NumberFromString })]);

export interface Queries<TModel extends Model.Any> {
	aggregate: Aggregate<TModel>;
	count: (
		query?: Pick<FindMany<TModel, Key<TModel>>, "where">,
	) => Effect.Effect<number, SqlError | Schema.SchemaError, TModel["fields"][Key<TModel>]["EncodingServices"]>;
	findMany: <TKey extends Key<TModel> = Key<TModel>>(
		query?: FindMany<TModel, TKey>,
	) => Effect.Effect<
		Pick<Row<TModel>, TKey>[],
		SqlError | Schema.SchemaError,
		TModel["fields"][Key<TModel>]["EncodingServices"] | TModel["fields"][TKey]["DecodingServices"]
	>;
	findOne: <TKey extends Key<TModel> = Key<TModel>>(
		query?: FindOne<TModel, TKey>,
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

export function makeQueries<TModel extends Model.Any>(
	model: TModel,
	options: {
		readonly recordRead: RecordRead;
		readonly tableName: string;
		readonly spanPrefix: string;
	},
): Effect.Effect<Queries<TModel>, never, SqlClient.SqlClient> {
	return Effect.fnUntraced(function* () {
		const sql = yield* SqlClient.SqlClient;
		const { fieldAt, where } = yield* makeFilter(model);
		const readLatest = yield* makeLatestPerGroup(model, options.tableName);
		const { decodeLimit, orderClause, limitClause } = yield* makeQueryClauses(fieldAt);
		const aggregate = yield* makeAggregate(model, options);
		function count(query?: Pick<FindMany<TModel, Key<TModel>>, "where">): ReturnType<Queries<TModel>["count"]>;
		function count(query: Pick<FindMany<TModel, Key<TModel>>, "where"> = {}): Effect.Effect<number, SqlError | Schema.SchemaError, unknown> {
			return Effect.gen(function* () {
				const predicate = yield* where(query.where, true, true);
				yield* options.recordRead(query.where);
				const rows = yield* sql`select cast(count(*) as text) as count from ${sql(options.tableName)} where ${predicate}`;
				const [result] = yield* Schema.decodeUnknownEffect(CountResult)(rows);
				return result.count;
			}).pipe(Effect.withSpan(`${options.spanPrefix}.count`));
		}
		function findMany<TKey extends Key<TModel> = Key<TModel>>(
			query?: FindMany<TModel, TKey>,
		): Effect.Effect<
			Pick<Row<TModel>, TKey>[],
			SqlError | Schema.SchemaError,
			TModel["fields"][Key<TModel>]["EncodingServices"] | TModel["fields"][TKey]["DecodingServices"]
		>;
		// Object.fromEntries erases the selected key-to-schema correspondence, so the typed overload restates it.
		function findMany(query: FindMany<TModel, Key<TModel>> = {}): Effect.Effect<unknown, SqlError | Schema.SchemaError, unknown> {
			return Effect.gen(function* () {
				const keys = query.select ?? Object.keys(model.fields);
				yield* Effect.forEach(keys, fieldAt);
				const predicate = yield* where(query.where, true, true);
				const order = yield* orderClause(query.orderBy);
				const limit = yield* limitClause(query.limit);
				yield* options.recordRead(query.where);
				const rows =
					yield* sql`select ${sql.csv(keys.map((column) => sql`${sql(column)}`))} from ${sql(options.tableName)} where ${predicate} ${order} ${limit}`;
				const fields = Object.fromEntries(keys.map((key) => [key, model.fields[key]]));
				return yield* Schema.decodeUnknownEffect(Schema.Array(Schema.Struct(fields)))(rows);
			}).pipe(Effect.withSpan(`${options.spanPrefix}.findMany`));
		}
		function latestPerGroup(query: LatestPerGroup<TModel>): ReturnType<Queries<TModel>["latestPerGroup"]>;
		function latestPerGroup(query: LatestPerGroup<TModel>): Effect.Effect<unknown, SqlError | Schema.SchemaError, unknown> {
			return Effect.gen(function* () {
				const order = yield* orderClause(query.orderBy);
				const rowLimit = yield* decodeLimit(query.limit);
				yield* options.recordRead(query.where);
				return yield* readLatest(query, order, rowLimit);
			}).pipe(Effect.withSpan(`${options.spanPrefix}.latestPerGroup`));
		}
		const findOne: Queries<TModel>["findOne"] = (query = {}) =>
			findMany({ ...query, limit: 1 }).pipe(Effect.map(Array.head), Effect.withSpan(`${options.spanPrefix}.findOne`));
		return { aggregate, count, findMany, findOne, latestPerGroup };
	})();
}
