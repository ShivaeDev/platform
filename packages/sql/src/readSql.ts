import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { isComposite } from "@shivaedev/changes/compositeKeys.ts";
import { type BucketKey, type ItemKey, Key, recordKey } from "@shivaedev/changes/keys.ts";
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import { storedKeyValue } from "#storedKeyValue.ts";

const isKey = Schema.is(Key);

function isReadKey(value: unknown): value is BucketKey | ItemKey {
	return isKey(value) && value._tag !== "List";
}

const readMarked = Effect.fnUntraced(function* (strings: TemplateStringsArray, args: readonly unknown[]) {
	const keys = args.filter(isReadKey);
	const multiColumn = keys.find(isComposite);
	if (multiColumn !== undefined) {
		return yield* Effect.die(
			new Error(
				`readSql cannot bind the composite row ${recordKey(multiColumn.collection, multiColumn.id)} as one parameter, because it spans several columns. Bind each column's value and declare the key in the query's reads.`,
			),
		);
	}
	const sql = yield* SqlClient.SqlClient;
	yield* recordRead(keys, { inferred: true });
	return yield* sql(strings, ...(yield* Effect.forEach(args, (arg) => (isReadKey(arg) ? storedKeyValue(arg) : Effect.succeed(arg)))));
});

export function readSql<TRow extends Schema.Constraint>(row: TRow) {
	const decode = Schema.decodeUnknownEffect(Schema.Array(row));
	// A traced function is called right here in the app's file, so a failure names that line.
	return Effect.fn("Sql.readSql")(function* (
		strings: TemplateStringsArray,
		...args: readonly unknown[]
	): Effect.fn.Return<readonly TRow["Type"][], SqlError | Schema.SchemaError, SqlClient.SqlClient | TRow["DecodingServices"]> {
		return yield* decode(yield* readMarked(strings, args));
	});
}
