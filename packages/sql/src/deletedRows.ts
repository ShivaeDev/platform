import { DateTime, Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { type DefinedEntryRequired, type DeleteFilter, restrictingFilter } from "#deleteFilter.ts";
import type { RecordRead } from "#recordRepositoryRead.ts";
import type { RepositoryChanges } from "#repositoryChanges.ts";
import { type FindManyFilter, makeFilter } from "#repositoryFilter.ts";

type Row<TModel extends Model.Any> = Schema.Struct.Type<TModel["fields"]>;
type Reads<TModel extends Model.Any, A> = Effect.Effect<
	A,
	SqlError | Schema.SchemaError,
	TModel["fields"][keyof TModel["fields"]]["DecodingServices" | "EncodingServices"]
>;

export interface DeletedRows<TModel extends Model.Any> {
	// What was deleted in the last 30 days, the newest first.
	readonly recentlyDeleted: (query?: {
		readonly where?: FindManyFilter<TModel>;
	}) => Reads<TModel, (Row<TModel> & { readonly deletedAt: DateTime.Utc })[]>;
	// Brings rows back and returns them. A row that was deleted more than 30 days ago is not among them.
	readonly restore: ((where: DeleteFilter<TModel>) => Reads<TModel, Row<TModel>[]>) &
		((where: FindManyFilter<TModel> & DefinedEntryRequired) => Reads<TModel, Row<TModel>[]>);
}

export function withDeleted(table: string) {
	return `${table}_with_deleted`;
}

export const oldestKept = Effect.map(DateTime.now, (now) => DateTime.formatIso(DateTime.subtract(now, { days: 30 })));

export const makeDeletedRows = Effect.fnUntraced(function* (
	model: Model.Any,
	{ recordRead, spanPrefix, tableName }: { readonly recordRead: RecordRead; readonly spanPrefix: string; readonly tableName: string },
	changes: RepositoryChanges,
) {
	const sql = yield* SqlClient.SqlClient;
	const { where } = yield* makeFilter(model);
	const every = sql(withDeleted(tableName));
	const filterRecord = Schema.decodeUnknownEffect(Schema.Record(Schema.PropertyKey, Schema.Unknown));
	const rows = Schema.decodeUnknownEffect(Schema.Array(Schema.Struct(model.fields)));
	const deletedRows = Schema.decodeUnknownEffect(Schema.Array(Schema.Struct({ ...model.fields, deletedAt: Schema.DateTimeUtcFromDate })));
	return {
		recentlyDeleted: (query: { readonly where?: Readonly<Record<string, unknown>> } = {}) =>
			Effect.gen(function* () {
				const clause = yield* where(query.where);
				yield* recordRead(query.where);
				return yield* deletedRows(
					yield* sql`select *, deleted_at as ${sql("deletedAt")} from ${every} where deleted_at > ${yield* oldestKept} and ${clause} order by deleted_at desc`,
				);
			}).pipe(Effect.withSpan(`${spanPrefix}.recentlyDeleted`)),
		restore: (input: unknown) =>
			Effect.gen(function* () {
				const clause = yield* where(yield* Effect.flatMap(filterRecord(input), restrictingFilter));
				const restored =
					yield* sql`update ${every} set deleted_at = null where deleted_at > ${yield* oldestKept} and ${clause} returning ${changes.returning()}`;
				yield* changes.record(restored);
				return yield* rows(restored);
			}).pipe(changes.write, Effect.withSpan(`${spanPrefix}.restore`)),
	};
});
