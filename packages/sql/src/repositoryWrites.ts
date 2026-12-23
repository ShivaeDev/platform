import { Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import { SqlClient, SqlSchema } from "effect/sql";
import { restrictingFilter } from "#deleteFilter.ts";
import { wholeRowValues } from "#generatedOnUpdate.ts";
import { generatedValues } from "#generatedValues.ts";
import type { RepositoryChanges } from "#repositoryChanges.ts";
import { makeFilter } from "#repositoryFilter.ts";
import { selectedUpdate } from "#repositoryUpdate.ts";

export const repositoryWrites = Effect.fnUntraced(function* (
	model: Model.Any,
	options: { readonly idColumns: readonly string[]; readonly tableName: string; readonly spanPrefix: string },
	changes: RepositoryChanges,
) {
	const sql = yield* SqlClient.SqlClient;
	const { idColumns, tableName, spanPrefix } = options;
	const { where } = yield* makeFilter(model);
	const record = Schema.decodeUnknownEffect(Schema.Record(Schema.String, Schema.Unknown));
	const filterRecord = Schema.decodeUnknownEffect(Schema.Record(Schema.PropertyKey, Schema.Unknown));
	function predicate(input: Readonly<Record<string, unknown>>) {
		return sql.and(idColumns.map((column) => sql`${sql(column)} = ${input[column]}`));
	}
	function insert(input: unknown) {
		return Effect.flatMap(record(input), (row) =>
			(Object.keys(row).length === 0
				? sql`insert into ${sql(tableName)} default values returning ${changes.returning()}`
				: sql`insert into ${sql(tableName)} ${sql.insert(row)} returning ${changes.returning()}`
			).pipe(Effect.tap(changes.record)),
		);
	}
	function update(input: unknown) {
		return Effect.flatMap(record(input), (row) =>
			sql`update ${sql(tableName)} set ${sql.update(row, idColumns)} where ${predicate(row)} returning ${changes.returning()}`.pipe(
				Effect.tap(changes.record),
			),
		);
	}
	const insertRow = SqlSchema.findOne({
		execute: insert,
		Request: model.insert,
		Result: model,
	});
	const insertVoid = SqlSchema.void({ execute: insert, Request: model.insert });
	const updateRow = SqlSchema.findOne({
		execute: update,
		Request: model.update,
		Result: model,
	});
	const updateVoid = SqlSchema.void({ execute: update, Request: model.update });
	const inserted = generatedValues(model.insert);
	const updated = wholeRowValues(model);
	function selected(input: unknown, columns: readonly string[], returning: boolean) {
		return Effect.gen(function* () {
			const row = yield* record(input);
			const { Request, values } = yield* selectedUpdate(model, columns, idColumns, row);
			return yield* returning
				? SqlSchema.findOne({
						execute: update,
						Request,
						Result: model,
					})(values)
				: SqlSchema.void({ execute: update, Request })(values);
		});
	}
	const idColumn = idColumns[0] ?? "";
	const key = model.fields[idColumn];
	if (key === undefined) {
		return yield* Effect.die(new Error("Unknown repository ID column"));
	}
	const isKey = Schema.is(key);
	const removeByKey = SqlSchema.void({
		execute: (id) =>
			Effect.flatMap(record({ [idColumn]: id }), (encoded) =>
				sql`delete from ${sql(tableName)} where ${predicate(encoded)} returning ${changes.returning()}`.pipe(Effect.tap(changes.record)),
			),
		Request: key,
	});
	function remove(input: unknown) {
		return idColumns.length === 1 && isKey(input)
			? removeByKey(input)
			: Effect.flatMap(Effect.flatMap(filterRecord(input), restrictingFilter), (filter) =>
					Effect.flatMap(where(filter, true, true), (clause) =>
						sql`delete from ${sql(tableName)} where ${clause} returning ${changes.returning()}`.pipe(Effect.tap(changes.record), Effect.asVoid),
					),
				);
	}
	return {
		delete: (id: unknown) => changes.write(remove(id)).pipe(Effect.withSpan(`${spanPrefix}.delete`)),
		insert: (input: unknown) =>
			changes
				.write(Effect.flatMap(inserted(input), insertRow).pipe(Effect.catchTag("NoSuchElementError", Effect.die)))
				.pipe(Effect.withSpan(`${spanPrefix}.insert`)),
		insertVoid: (input: unknown) => changes.write(Effect.flatMap(inserted(input), insertVoid)).pipe(Effect.withSpan(`${spanPrefix}.insertVoid`)),
		update: (input: unknown, settings?: { readonly onMissing?: "fail"; readonly columns?: readonly string[] }) => {
			const result = settings?.columns === undefined ? Effect.flatMap(updated(input), updateRow) : selected(input, settings.columns, true);
			return changes
				.write(settings?.onMissing === "fail" ? result : result.pipe(Effect.catchTag("NoSuchElementError", Effect.die)))
				.pipe(Effect.withSpan(`${spanPrefix}.update`));
		},
		updateVoid: (input: unknown, settings?: { readonly columns: readonly string[] }) =>
			changes
				.write(settings === undefined ? Effect.flatMap(updated(input), updateVoid) : selected(input, settings.columns, false))
				.pipe(Effect.withSpan(`${spanPrefix}.updateVoid`)),
	};
});
