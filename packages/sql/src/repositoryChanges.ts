import { Effect, Option } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { declaredBuckets } from "@shivaedev/changes/buckets.ts";
import { compositeId, invalidationKeys, type Key, recordKey } from "@shivaedev/changes/keys.ts";
import { announceNames, transact } from "#transact.ts";

export type RepositoryChanges = Effect.Success<ReturnType<typeof repositoryChanges>>;

export const repositoryChanges = Effect.fnUntraced(function* (model: Model.Any, table: string, columns: readonly string[]) {
	const sql = yield* SqlClient.SqlClient;
	const buckets = declaredBuckets(model.fields).map(({ decode, field }, index) => ({ decode, field, old: `shivaeOldBucket${index}` }));
	const bucketKeys = Effect.fnUntraced(function* (row: Readonly<Record<string, unknown>>) {
		const keys: Key[] = [];
		for (const { decode, field, old } of buckets) {
			for (const stored of [row[field], row[old]]) {
				const value = stored === null || stored === undefined ? undefined : yield* decode(stored);
				if (value !== null && value !== undefined) {
					keys.push({ _tag: "Bucket", collection: table, field, value });
				}
			}
		}
		return invalidationKeys(keys);
	});
	function returning(base = sql`*`) {
		return sql.csv([base, ...buckets.map(({ field, old }) => sql`old.${sql(field)} as ${sql(old)}`)]);
	}
	const initial = yield* Effect.serviceOption(Reactivity.Reactivity);
	const fallback = Option.isSome(initial) ? initial.value : yield* Reactivity.make;
	function provide<A, E, R>(effect: Effect.Effect<A, E, R | Reactivity.Reactivity | SqlClient.SqlClient>) {
		return Effect.flatMap(Effect.serviceOption(Reactivity.Reactivity), (current) =>
			effect.pipe(
				Effect.provideService(SqlClient.SqlClient, sql),
				Effect.provideService(
					Reactivity.Reactivity,
					Option.getOrElse(current, () => fallback),
				),
			),
		);
	}
	const record = Effect.fnUntraced(function* (rows: readonly Readonly<Record<string, unknown>>[]) {
		if (rows.length === 0) {
			return;
		}
		const keys = new Set<string>([table]);
		for (const row of rows) {
			const id = columns.length === 1 ? row[columns[0] ?? ""] : compositeId(columns.map((column) => row[column]));
			keys.add(recordKey(table, id));
			for (const key of yield* bucketKeys(row)) {
				keys.add(key);
			}
		}
		yield* provide(announceNames([...keys]));
	});
	function write<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return provide(transact(effect));
	}
	return { record, returning, write };
});
