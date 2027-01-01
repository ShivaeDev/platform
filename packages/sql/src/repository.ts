import { Data, Effect, type Schema } from "effect";
import type { Model } from "effect/schema";
import type { SqlClient } from "effect/sql";
import { type BatchWrites, makeInsertMany } from "#batchWrites.ts";
import type { ColumnKey } from "#ColumnKey.ts";
import { type ConflictColumns, type ConflictWrites, makeConflictWrites } from "#conflictWrites.ts";
import { declareModel } from "#declareModel.ts";
import { type DeletedRows, makeDeletedRows } from "#deletedRows.ts";
import { loadColumnKeyFor, type RepositoryBuild, refuseKeyFields } from "#encryptedKeys.ts";
import { type InsertOrFind, makeInsertOrFind } from "#insertOrFind.ts";
import { makeFindById } from "#makeFindById.ts";
import { keeperColumns } from "#markedColumns.ts";
import type { KeyColumn, PrimaryKey, VersionColumn } from "#PrimaryKey.ts";
import { makeRecordRead } from "#recordRepositoryRead.ts";
import { repositoryChanges } from "#repositoryChanges.ts";
import { type RepositoryOptions, type RepositoryTable, resolveRepositoryOptions, validateRepositoryCollection } from "#repositoryCollection.ts";
import { makeQueries } from "#repositoryQueries.ts";
import type { Repository, VersionedRepository } from "#repositoryShapes.ts";
import { repositoryWrites } from "#repositoryWrites.ts";
import type { SaysWhatTheGroupLoses } from "#WhoseColumn.ts";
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
}> {}

export function makeRepository<
	TModel extends Model.Any,
	const TConflict extends ConflictColumns<TModel>,
	const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">,
	const TVersion extends VersionColumn<TModel, TId> = VersionColumn<TModel, TId>,
>(
	model: TModel & SaysWhatTheGroupLoses<TModel>,
	options: RepositoryOptions<TModel, TId> & {
		readonly versionColumn: TVersion;
		readonly conflictColumns: TConflict;
	},
): RepositoryBuild<
	TModel,
	VersionedRepository<TModel, TId, TVersion> & Pick<ConflictWrites<TModel, never>, "insertOrIgnore"> & InsertOrFind<TModel, TId, TConflict>
>;
export function makeRepository<
	TModel extends Model.Any,
	const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">,
	const TVersion extends VersionColumn<TModel, TId> = VersionColumn<TModel, TId>,
>(
	model: TModel & SaysWhatTheGroupLoses<TModel>,
	options: RepositoryOptions<TModel, TId> & {
		readonly versionColumn: TVersion;
		readonly conflictColumns?: never;
	},
): RepositoryBuild<TModel, VersionedRepository<TModel, TId, TVersion>>;
export function makeRepository<
	TModel extends Model.Any,
	const TConflict extends ConflictColumns<TModel>,
	const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">,
>(
	model: TModel & SaysWhatTheGroupLoses<TModel>,
	options: RepositoryOptions<TModel, TId> & {
		readonly versionColumn?: never;
		readonly conflictColumns: TConflict;
	},
): RepositoryBuild<
	TModel,
	Repository<TModel, TId> &
		BatchWrites<TModel> &
		ConflictWrites<TModel, TConflict[number] | KeyColumn<TModel, TId>> &
		InsertOrFind<TModel, TId, TConflict>
>;
export function makeRepository<TModel extends Model.Any, const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">>(
	model: TModel & SaysWhatTheGroupLoses<TModel>,
	options: RepositoryOptions<TModel, TId> & { readonly keepsDeleted: true; readonly versionColumn?: never; readonly conflictColumns?: never },
): RepositoryBuild<TModel, Repository<TModel, TId> & BatchWrites<TModel> & DeletedRows<TModel>>;
export function makeRepository<TModel extends Model.Any, const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">>(
	model: TModel & SaysWhatTheGroupLoses<TModel>,
	options: RepositoryOptions<TModel, TId> & { readonly versionColumn?: never; readonly conflictColumns?: never },
): RepositoryBuild<TModel, Repository<TModel, TId> & BatchWrites<TModel>>;
export function makeRepository(model: Model.Any, options: AnyOptions): Effect.Effect<unknown, never, SqlClient.SqlClient | ColumnKey> {
	return build(model, options);
}

type AnyOptions = RepositoryTable & {
	readonly idColumn?: PropertyKey | readonly PropertyKey[];
	readonly keepsDeleted?: true;
	readonly versionColumn?: string;
	readonly conflictColumns?: readonly string[];
};

const build = Effect.fnUntraced(function* (model: Model.Any, options: AnyOptions) {
	const resolved = resolveRepositoryOptions(options);
	const { conflictColumns, idColumn, tableName, versionColumn } = resolved;
	const { fields } = model;
	const keepsDeleted = options.keepsDeleted === true;
	const keyColumns = (typeof idColumn === "object" ? idColumn : [idColumn]).map(String);
	// Changes are announced under the declared key, which the client knows. The database is asked for whose the row is as well.
	const idColumns = [...new Set([...keyColumns, ...keeperColumns(fields)])];
	yield* refuseKeyFields(tableName, fields, { conflictColumns, idColumns: keyColumns });
	yield* validateRepositoryCollection(fields, resolved);
	yield* declareModel(model, tableName, { keepsDeleted });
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
