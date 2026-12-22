import { Effect, Option } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { declaredBuckets } from "@shivaedev/changes/buckets.ts";
import { collectionInvalidationKeys, compositeId, invalidationKeys, type Key, recordKey } from "@shivaedev/changes/keys.ts";
import { ChangeDeclarations } from "#ChangeDeclarations.ts";
import { declaredOwner } from "#owner.ts";
import { RepositoryModels } from "#RepositoryModels.ts";
import { sqlNameTransforms } from "#sqlNameTransforms.ts";
import { invalidateOnCommit, transact } from "#transact.ts";

export type RepositoryChanges = Effect.Success<ReturnType<typeof repositoryChanges>>;

export const repositoryChanges = Effect.fnUntraced(function* (model: Model.Any, table: string, columns: readonly string[]) {
	const sql = yield* SqlClient.SqlClient;
	const { fields } = model;
	// Every repository builds its changes once here, so this is where the host learns the model it is built on.
	const ownerField = yield* declaredOwner(table, fields);
	const names = yield* sqlNameTransforms;
	function storedName(name: string) {
		return names?.transformQueryNames?.(name) ?? name;
	}
	yield* (yield* RepositoryModels).declare({
		model,
		owner: ownerField === undefined ? undefined : { column: storedName(ownerField), field: ownerField },
		table: storedName(table),
	});
	const buckets = declaredBuckets(fields).map(({ decode, field }, index) => ({ decode, field, old: `shivaeOldBucket${index}` }));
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
		const declarations = yield* ChangeDeclarations;
		yield* declarations.declare(table, [...keys], rows.length);
		yield* provide(invalidateOnCommit([...keys]));
	});
	function write<A, E, R>(effect: Effect.Effect<A, E, R>) {
		return provide(transact(effect));
	}
	const recordTable = Effect.fnUntraced(function* (rows: number) {
		if (rows === 0) {
			return;
		}
		const declarations = yield* ChangeDeclarations;
		const keys = collectionInvalidationKeys(table);
		yield* declarations.declare(table, keys, rows);
		yield* provide(invalidateOnCommit(keys));
	});
	return { record, recordTable, returning, write };
});
