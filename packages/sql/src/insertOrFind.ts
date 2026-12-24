import { type Cause, Effect, Option, type Schema } from "effect";
import type { Model } from "effect/schema";
import type { SqlError } from "effect/sql/SqlError";
import type { PrimaryKey } from "#compositeRepository.ts";
import type { UpsertRow } from "#upsertResult.ts";
import type { KeyColumn } from "#versionedRepository.ts";
import type { WriteInput } from "#WriteInput.ts";

export interface InsertOrFindWrite<TModel extends Model.Any, TKey extends keyof TModel["fields"]> {
	readonly insertOrFind: (
		input: WriteInput<TModel["insert"]>,
	) => Effect.Effect<
		UpsertRow<TModel["Type"]>,
		SqlError | Schema.SchemaError | Cause.NoSuchElementError,
		TModel["insert"]["EncodingServices"] | TModel["DecodingServices"] | TModel["fields"][TKey]["EncodingServices"]
	>;
}

// The stored row is found by the whole key, so a table whose rows conflict on something else, such as a taken name, does not offer this.
export type InsertOrFind<TModel extends Model.Any, TId extends PrimaryKey<TModel>, TConflict extends readonly PropertyKey[]> = [
	TConflict[number],
] extends [KeyColumn<TModel, TId>]
	? InsertOrFindWrite<TModel, KeyColumn<TModel, TId>>
	: unknown;

export function makeInsertOrFind<R>(options: {
	readonly findById: (id: unknown) => Effect.Effect<unknown, unknown, R>;
	readonly idColumns: readonly string[];
	readonly insertOrIgnore: (input: unknown) => Effect.Effect<Option.Option<unknown>, unknown, R>;
	readonly spanPrefix: string;
}) {
	const { findById, idColumns, insertOrIgnore, spanPrefix } = options;
	function keyOf(input: Readonly<Record<string, unknown>>) {
		return idColumns.length === 1 ? input[idColumns[0] ?? ""] : Object.fromEntries(idColumns.map((column) => [column, input[column]]));
	}
	return (input: Readonly<Record<string, unknown>>) =>
		Effect.gen(function* () {
			const inserted = yield* insertOrIgnore(input);
			return Option.isSome(inserted) ? { inserted: true, row: inserted.value } : { inserted: false, row: yield* findById(keyOf(input)) };
		}).pipe(Effect.withSpan(`${spanPrefix}.insertOrFind`));
}
