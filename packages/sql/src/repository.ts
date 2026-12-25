import { Data, Effect, type Schema } from "effect";
import type { Model } from "effect/schema";
import type { SqlClient } from "effect/sql";
import { type BatchWrites, makeInsertMany } from "#batchWrites.ts";
import type { ColumnKey } from "#ColumnKey.ts";
import { makeCompositeCrud, type PrimaryKey, type Repository } from "#compositeRepository.ts";
import { type ConflictColumns, type ConflictWrites, makeConflictWrites } from "#conflictWrites.ts";
import { type DeletedRows, makeDeletedRows } from "#deletedRows.ts";
import { loadColumnKeyFor, type RepositoryBuild, refuseKeyFields } from "#encryptedKeys.ts";
import { type InsertOrFind, makeInsertOrFind } from "#insertOrFind.ts";
import { makeRecordRead } from "#recordRepositoryRead.ts";
import { repositoryChanges } from "#repositoryChanges.ts";
import { type RepositoryOptions, resolveRepositoryOptions, validateRepositoryCollection } from "#repositoryCollection.ts";
import type { FindManyFilter } from "#repositoryFilter.ts";
import { makeQueries, type Queries } from "#repositoryQueries.ts";
import type { VersionedRepositoryShape } from "#VersionedRepositoryShape.ts";
import { type IdColumn, makeVersionedWrites, type VersionColumn } from "#versionedRepository.ts";

type Key<TModel extends Model.Any> = Extract<keyof TModel["fields"] & keyof Row<TModel>, string>;
type Row<TModel extends Model.Any> = Schema.Struct.Type<TModel["fields"]>;

export interface OrderBy<TModel extends Model.Any> {
	readonly direction: "asc" | "desc";
	readonly field: Key<TModel>;
}

export interface FindMany<TModel extends Model.Any, TKey extends Key<TModel>> {
	readonly limit?: number;
	readonly orderBy?: OrderBy<TModel> | readonly [OrderBy<TModel>, ...OrderBy<TModel>[]];
	readonly select?: readonly [TKey, ...TKey[]];
	readonly where?: FindManyFilter<TModel>;
}

export type FindOne<TModel extends Model.Any, TKey extends Key<TModel>> = Omit<FindMany<TModel, TKey>, "limit">;

export interface LatestPerGroup<TModel extends Model.Any> {
	readonly limit: number;
	readonly orderBy: readonly [OrderBy<TModel>, ...OrderBy<TModel>[]];
	readonly partitionBy: readonly [Key<TModel>, ...Key<TModel>[]];
	readonly where?: FindManyFilter<TModel>;
}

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
	model: TModel,
	options: RepositoryOptions<TModel, TId> & {
		readonly versionColumn: TVersion;
		readonly conflictColumns: TConflict;
	},
): RepositoryBuild<
	TModel,
	VersionedRepositoryShape<TModel, TId, TVersion> & Pick<ConflictWrites<TModel, never>, "insertOrIgnore"> & InsertOrFind<TModel, TId, TConflict>
>;
export function makeRepository<
	TModel extends Model.Any,
	const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">,
	const TVersion extends VersionColumn<TModel, TId> = VersionColumn<TModel, TId>,
>(
	model: TModel,
	options: RepositoryOptions<TModel, TId> & {
		readonly versionColumn: TVersion;
		readonly conflictColumns?: never;
	},
): RepositoryBuild<TModel, VersionedRepositoryShape<TModel, TId, TVersion>>;
export function makeRepository<
	TModel extends Model.Any,
	const TConflict extends ConflictColumns<TModel>,
	const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">,
>(
	model: TModel,
	options: RepositoryOptions<TModel, TId> & {
		readonly versionColumn?: never;
		readonly conflictColumns: TConflict;
	},
): RepositoryBuild<
	TModel,
	Repository<TModel, TId> &
		BatchWrites<TModel> &
		Queries<TModel> &
		ConflictWrites<TModel, TConflict[number] | (TId extends readonly PropertyKey[] ? TId[number] : TId)> &
		InsertOrFind<TModel, TId, TConflict>
>;
export function makeRepository<TModel extends Model.Any, const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">>(
	model: TModel,
	options: RepositoryOptions<TModel, TId> & { readonly keepsDeleted: true; readonly versionColumn?: never; readonly conflictColumns?: never },
): RepositoryBuild<TModel, Repository<TModel, TId> & BatchWrites<TModel> & Queries<TModel> & DeletedRows<TModel>>;
export function makeRepository<TModel extends Model.Any, const TId extends PrimaryKey<TModel> = Extract<PrimaryKey<TModel>, "id">>(
	model: TModel,
	options: RepositoryOptions<TModel, TId> & { readonly versionColumn?: never; readonly conflictColumns?: never },
): RepositoryBuild<TModel, Repository<TModel, TId> & BatchWrites<TModel> & Queries<TModel>>;
export function makeRepository<TModel extends Model.Any, TId extends IdColumn<TModel>>(
	model: TModel,
	options: RepositoryOptions<TModel, TId | readonly [TId, TId, ...TId[]]> & {
		readonly keepsDeleted?: true;
		readonly versionColumn?: string;
		readonly conflictColumns?: readonly string[];
	},
): Effect.Effect<unknown, never, SqlClient.SqlClient | ColumnKey> {
	return Effect.fnUntraced(function* () {
		const resolved = resolveRepositoryOptions(options);
		const { idColumn, tableName } = resolved;
		const keepsDeleted = options.keepsDeleted === true;
		const idColumns = (typeof idColumn === "object" ? idColumn : [idColumn]).map(String);
		yield* refuseKeyFields(tableName, model.fields, { conflictColumns: options.conflictColumns, idColumns });
		yield* validateRepositoryCollection(model.fields, resolved);
		const changes = yield* repositoryChanges(model, tableName, idColumns, { keepsDeleted });
		yield* loadColumnKeyFor(model.fields);
		const recordRead = makeRecordRead(model, { idColumns, tableName });
		const crud = yield* makeCompositeCrud(model, { ...resolved, columns: idColumns, keepsDeleted, recordRead }, changes);
		const queries = yield* makeQueries(model, { ...resolved, recordRead });
		const { conflictColumns, versionColumn } = options;
		const writes =
			versionColumn === undefined
				? {
						insertMany: yield* makeInsertMany(model, { ...resolved, changes }, "insertMany"),
						...(conflictColumns === undefined ? {} : yield* makeConflictWrites(model, { ...resolved, changes, conflictColumns, idColumns })),
					}
				: yield* makeVersionedWrites(model, {
						...resolved,
						changes,
						conflict: (id, expectedVersion, reason) => new OptimisticConcurrencyError({ expectedVersion, id, reason, tableName }),
						idColumns,
						versionColumn,
					});
		const { insertOrIgnore } = writes;
		return {
			...crud,
			...queries,
			...(keepsDeleted ? yield* makeDeletedRows(model, { ...resolved, recordRead }, changes) : {}),
			...writes,
			...(insertOrIgnore === undefined
				? {}
				: { insertOrFind: makeInsertOrFind({ ...resolved, findById: crud.findById, idColumns, insertOrIgnore }) }),
		};
	})();
}
