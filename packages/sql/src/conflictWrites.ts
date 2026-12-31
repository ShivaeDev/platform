import { Array, Effect, type Option, type Schema } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { type InsertMany, makeInsertMany } from "#batchWrites.ts";
import { makeConflictClause } from "#makeConflictClause.ts";
import type { RepositoryChanges } from "#repositoryChanges.ts";
import type { UpsertFilter } from "#UpsertFilter.ts";
import type { UpsertRow } from "#upsertResult.ts";
import type { WriteInput } from "#WriteInput.ts";

export type InsertColumn<TModel extends Model.Any> = Extract<keyof TModel["insert"]["Type"] & keyof TModel["fields"], string>;
export type ConflictColumns<TModel extends Model.Any> = readonly [InsertColumn<TModel>, ...InsertColumn<TModel>[]];
type UpdateColumn<TModel extends Model.Any, TExcluded extends PropertyKey> = Exclude<
	InsertColumn<TModel> & keyof TModel["update"]["Type"],
	TExcluded
>;
interface UpdateOptions<TModel extends Model.Any, TExcluded extends PropertyKey> {
	readonly updateColumns: readonly [UpdateColumn<TModel, TExcluded>, ...UpdateColumn<TModel, TExcluded>[]];
}
type WriteServices<TModel extends Model.Any> = TModel["insert"]["EncodingServices"] | TModel["DecodingServices"];
type FilterServices<TModel extends Model.Any> = TModel["fields"][keyof TModel["fields"]]["EncodingServices"];
export interface ConflictWrites<TModel extends Model.Any, TExcluded extends PropertyKey> {
	readonly insertManyOrIgnore: InsertMany<TModel>;
	readonly insertOrIgnore: (
		input: WriteInput<TModel["insert"]>,
	) => Effect.Effect<Option.Option<TModel["Type"]>, SqlError | Schema.SchemaError, WriteServices<TModel>>;
	readonly upsert: {
		(
			input: WriteInput<TModel["insert"]>,
			options: UpdateOptions<TModel, TExcluded> & { readonly updateWhere: UpsertFilter<TModel> },
		): Effect.Effect<Option.Option<UpsertRow<TModel["Type"]>>, SqlError | Schema.SchemaError, WriteServices<TModel> | FilterServices<TModel>>;
		(
			input: WriteInput<TModel["insert"]>,
			options: UpdateOptions<TModel, TExcluded> & { readonly updateWhere?: never },
		): Effect.Effect<UpsertRow<TModel["Type"]>, SqlError | Schema.SchemaError, WriteServices<TModel>>;
	};
	readonly upsertMany: {
		(
			inputs: readonly WriteInput<TModel["insert"]>[],
			options: UpdateOptions<TModel, TExcluded> & { readonly updateWhere: UpsertFilter<TModel> },
		): Effect.Effect<UpsertRow<TModel["Type"]>[], SqlError | Schema.SchemaError, WriteServices<TModel> | FilterServices<TModel>>;
		(
			inputs: readonly WriteInput<TModel["insert"]>[],
			options: UpdateOptions<TModel, TExcluded> & { readonly updateWhere?: never },
		): Effect.Effect<UpsertRow<TModel["Type"]>[], SqlError | Schema.SchemaError, WriteServices<TModel>>;
	};
}

interface UpsertSettings {
	readonly updateColumns: readonly string[];
	readonly updateWhere?: Readonly<Record<string, unknown>>;
}

export const makeConflictWrites = Effect.fnUntraced(function* (
	model: Model.Any,
	options: {
		readonly changes: RepositoryChanges;
		readonly tableName: string;
		readonly conflictColumns: readonly string[];
		readonly idColumns: readonly string[];
		readonly versionColumn: string | undefined;
	},
) {
	const sql = yield* SqlClient.SqlClient;
	const clause = yield* makeConflictClause(model, options);
	function upsertAll(operation: string, inputs: readonly unknown[], { updateColumns, updateWhere }: UpsertSettings) {
		return Effect.flatMap(
			makeInsertMany(model, options, operation, (row) => clause(row, updateColumns, updateWhere), updateWhere === undefined ? "every" : "matching"),
			(upsertMany) => upsertMany(inputs),
		).pipe(Effect.provideService(SqlClient.SqlClient, sql));
	}
	const insertOrIgnore = yield* makeInsertMany(model, options, "insertOrIgnore", (row) => clause(row));
	return {
		insertManyOrIgnore: yield* makeInsertMany(model, options, "insertManyOrIgnore", (row) => clause(row)),
		insertOrIgnore: (input: unknown) => Effect.map(insertOrIgnore([input]), Array.head),
		upsert: (input: unknown, settings: UpsertSettings) =>
			Effect.flatMap(upsertAll("upsert", [input], settings), (rows) => {
				const written = Array.head(rows);
				return settings.updateWhere === undefined ? Effect.orDie(Effect.fromOption(written)) : Effect.succeed(written);
			}),
		upsertMany: (inputs: readonly unknown[], settings: UpsertSettings) => upsertAll("upsertMany", inputs, settings),
	};
});
