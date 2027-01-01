import { Effect, Schema, Struct } from "effect";
import type { Model } from "effect/schema";
import { SqlClient, SqlSchema } from "effect/sql";
import { heldRow } from "#heldRow.ts";
import type { RecordRead } from "#recordRepositoryRead.ts";
import { keyValues, rowWithKey, valuesOf } from "#rowKey.ts";

export const makeFindById = Effect.fnUntraced(function* (
	model: Model.Any,
	options: { readonly idColumns: readonly string[]; readonly recordRead: RecordRead; readonly tableName: string },
) {
	const sql = yield* SqlClient.SqlClient;
	const withKey = yield* rowWithKey;
	const held = yield* heldRow;
	const { idColumns, recordRead, tableName } = options;
	const find = SqlSchema.findOne({
		execute: (key) => Effect.flatMap(held, (lock) => sql`select * from ${sql(tableName)} where ${withKey(idColumns, key)} ${lock}`),
		Request: Schema.Struct(Struct.pick(model.fields, idColumns)),
		Result: model,
	});
	return (id: unknown) =>
		valuesOf(keyValues(idColumns, id)).pipe(Effect.tap(recordRead), Effect.flatMap(find), Effect.withSpan(`${tableName}.findById`));
});
