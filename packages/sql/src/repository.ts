import { Data, Effect, type Schema, SchemaAST } from "effect";
import type { Model } from "effect/schema";
import type { SqlClient } from "effect/sql";
import { type BatchWrites, makeInsertMany } from "#batchWrites.ts";
import type { ColumnKey } from "#ColumnKey.ts";
import { type ConflictWrites, makeConflictWrites } from "#conflictWrites.ts";
import { declareModel } from "#declareModel.ts";
import { type DeletedRows, makeDeletedRows } from "#deletedRows.ts";
import { loadColumnKeyFor, refuseKeyFields } from "#encryptedKeys.ts";
import { type InsertOrFind, makeInsertOrFind } from "#insertOrFind.ts";
import { makeFindById } from "#makeFindById.ts";
import { keeperColumns } from "#markedColumns.ts";
import type { KeyColumn, PrimaryKey, VersionOf } from "#PrimaryKey.ts";
import { makeRecordRead } from "#recordRepositoryRead.ts";
import { repositoryChanges } from "#repositoryChanges.ts";
import { type AnyTable, nameOf, validateRepositoryCollection } from "#repositoryCollection.ts";
import { makeQueries } from "#repositoryQueries.ts";
import type { Repository, VersionedRepository } from "#repositoryShapes.ts";
import { repositoryWrites } from "#repositoryWrites.ts";
import type { Accepted, ConflictOf, IdOf, KeepsOf } from "#tableOptions.ts";
import type { Where } from "#WhoseRows.ts";

type Key<TModel extends Model.Any> = Extract<keyof TModel["fields"] & keyof Row<TModel>, string>;
type Row<TModel extends Model.Any> = Schema.Struct.Type<TModel["fields"]>;

export interface OrderBy<TModel extends Model.Any> {
	readonly direction: "asc" | "desc";
	readonly field: Key<TModel>;
}

export type FindOne<TModel extends Model.Any, TKey extends Key<TModel>> = Where<TModel> & {
	readonly orderBy?: OrderBy<TModel> | readonly [OrderBy<TModel>, ...OrderBy<TModel>[]];
	readonly select?: readonly [TKey, ...TKey[]];
};
export type FindMany<TModel extends Model.Any, TKey extends Key<TModel>> = FindOne<TModel, TKey> & { readonly limit?: number };

export type LatestPerGroup<TModel extends Model.Any> = Where<TModel> & {
	readonly limit: number;
	readonly orderBy: readonly [OrderBy<TModel>, ...OrderBy<TModel>[]];
	readonly partitionBy: readonly [Key<TModel>, ...Key<TModel>[]];
};

export class OptimisticConcurrencyError extends Data.TaggedError("OptimisticConcurrencyError")<{
	readonly tableName: string;
	readonly id: unknown;
	readonly expectedVersion: number;
	readonly reason: "missing" | "stale";
}> {
	override get message() {
		const found = this.reason === "stale" ? "the row was saved by somebody else since" : "there is no such row";
		return `${this.tableName}: version ${this.expectedVersion} was expected, but ${found}`;
	}
}

type Chosen<TChosen> = [TChosen] extends [undefined] ? false : true;
// An insert and a stored row can only be "the same" by columns that every insert gives. A key that the database or the model makes is not among them: a second try would get another one.
type Given<TInput> = { [TKey in keyof TInput]-?: object extends Pick<TInput, TKey> ? never : TKey }[keyof TInput];
type Same<TModel extends Model.Any, TId extends PrimaryKey<TModel>, TConflict> = TConflict extends readonly PropertyKey[]
	? TConflict
	: [KeyColumn<TModel, TId>] extends [Given<TModel["insert"]["~type.make.in"]>]
		? readonly KeyColumn<TModel, TId>[]
		: undefined;

type Versioned<TModel extends Model.Any, TId extends PrimaryKey<TModel>, TSame> = VersionedRepository<TModel, TId, VersionOf<TModel, TId>> &
	(TSame extends readonly PropertyKey[] ? InsertOrFind<TModel, TId, TSame> & Pick<ConflictWrites<TModel, never>, "insertOrIgnore"> : unknown);
type KeyComesFromTheDatabase<TModel extends Model.Any, TId extends PrimaryKey<TModel>> = BatchWrites<TModel> & Repository<TModel, TId>;
type Unversioned<TModel extends Model.Any, TId extends PrimaryKey<TModel>, TSame> = TSame extends readonly PropertyKey[]
	? BatchWrites<TModel> & ConflictWrites<TModel, KeyColumn<TModel, TId> | TSame[number]> & InsertOrFind<TModel, TId, TSame> & Repository<TModel, TId>
	: KeyComesFromTheDatabase<TModel, TId>;

type Built<TModel extends Model.Any, TId extends PrimaryKey<TModel>, TConflict, TKeeps> = [VersionOf<TModel, TId>] extends [never]
	? Chosen<TKeeps> extends true
		? BatchWrites<TModel> & DeletedRows<TModel> & Repository<TModel, TId>
		: Unversioned<TModel, TId, Same<TModel, TId, TConflict>>
	: Versioned<TModel, TId, Same<TModel, TId, TConflict>>;
export type RepositoryOf<TModel extends Model.Any, TOptions> = Accepted<
	TModel,
	TOptions,
	Built<TModel, IdOf<TModel, TOptions>, ConflictOf<TOptions>, KeepsOf<TOptions>>
>;

export interface AnyOptions {
	readonly conflictColumns?: readonly string[] | undefined;
	readonly idColumn?: PropertyKey | readonly PropertyKey[] | undefined;
	readonly keepsDeleted?: true | undefined;
	readonly table: AnyTable;
}

export function repositoryOf(model: Model.Any, options: AnyOptions): Effect.Effect<unknown, never, SqlClient.SqlClient | ColumnKey> {
	return build(model, options);
}

function columnsOf(variant: Schema.Top) {
	return SchemaAST.isObjects(variant.ast) ? variant.ast.propertySignatures.map(({ name }) => name) : [];
}

const build = Effect.fnUntraced(function* (model: Model.Any, options: AnyOptions) {
	const { idColumn = "id", table } = options;
	const tableName = nameOf(table);
	const { fields } = model;
	const keepsDeleted = options.keepsDeleted === true;
	const keyColumns = (typeof idColumn === "object" ? idColumn : [idColumn]).map(String);
	const inserted = columnsOf(model.insert);
	const keyIsInserted = keyColumns.every((column) => inserted.includes(column));
	const conflictColumns = options.conflictColumns ?? (keyIsInserted && !keepsDeleted ? keyColumns : undefined);
	const versionColumn =
		!(keyColumns.includes("version") || inserted.includes("version")) && columnsOf(model.update).includes("version") ? "version" : undefined;
	// Changes are announced under the declared key, which the client knows. The database is asked for whose the row is as well.
	const idColumns = [...new Set([...keyColumns, ...keeperColumns(fields)])];
	yield* refuseKeyFields(tableName, fields, { conflictColumns, idColumns: keyColumns });
	yield* validateRepositoryCollection(fields, { tableName, ...(typeof table === "string" ? {} : { collection: table }) });
	yield* declareModel(model, tableName, { keepsDeleted, row: idColumns, same: conflictColumns });
	yield* loadColumnKeyFor(fields);
	const changes = yield* repositoryChanges(model, tableName, keyColumns);
	const recordRead = makeRecordRead(model, { idColumns: keyColumns, tableName });
	const shared = {
		changes,
		conflict: (id: unknown, expectedVersion: number, reason: "missing" | "stale") =>
			new OptimisticConcurrencyError({ expectedVersion, id, reason, tableName }),
		idColumns,
		keepsDeleted,
		recordRead,
		tableName,
		versionColumn,
	};
	const findById = yield* makeFindById(model, shared);
	const conflictWrites =
		conflictColumns === undefined ? undefined : yield* makeConflictWrites(model, { ...shared, conflictColumns, idColumns: keyColumns });
	return {
		...(yield* makeQueries(model, shared)),
		...(yield* repositoryWrites(model, shared)),
		...(versionColumn === undefined ? { ...conflictWrites, insertMany: yield* makeInsertMany(model, shared, "insertMany") } : {}),
		...(keepsDeleted ? yield* makeDeletedRows(model, shared, changes) : {}),
		...(conflictWrites === undefined
			? {}
			: { insertOrFind: makeInsertOrFind({ ...shared, findById, ...conflictWrites }), insertOrIgnore: conflictWrites.insertOrIgnore }),
		findById,
	};
});
