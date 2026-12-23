import { Context, Effect, Schema, SchemaGetter } from "effect";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { expectTypeOf } from "vitest";
import { type BucketKey, collection, compositeId, type ItemKey, type Key } from "@shivaedev/changes/keys.ts";
import { type MultiColumnKeyParameter, readSql } from "#readSql.ts";

const entries = collection("entries", Schema.Number, { ownerId: Schema.String });
const ledger = collection("ledger", Schema.String);

const Entry = Schema.Struct({ id: Schema.NumberFromString });
type Read<E = never> = Effect.Effect<readonly { readonly id: number }[], SqlError | Schema.SchemaError | E, SqlClient.SqlClient>;

const singleColumn = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	return yield* readSql(
		Entry,
	)`select id from ${sql("entries")} where owner_id = ${entries.bucket.ownerId("alice")} or id = ${entries.item(1)} limit ${10}`;
});
expectTypeOf(singleColumn).toEqualTypeOf<Read>();

expectTypeOf(readSql(Entry)`select id from ledger where label = ${"cash"}`).toEqualTypeOf<Read>();

declare const accountId: string;
declare const bucketKey: BucketKey;
declare const itemKey: ItemKey;
declare const key: Key;
declare const value: unknown;
type MayRefuse = Read<MultiColumnKeyParameter>;
// A string id spelled as compositeId spells several values is marked composite at runtime.
expectTypeOf(readSql(Entry)`select id from ledger where id = ${ledger.item(accountId)}`).toEqualTypeOf<MayRefuse>();
// A plain row key type may hold a composite row key, and a bucket key never spans columns.
expectTypeOf(readSql(Entry)`select id from entries where owner_id = ${bucketKey}`).toEqualTypeOf<Read>();
expectTypeOf(readSql(Entry)`select id from entries where id = ${itemKey}`).toEqualTypeOf<MayRefuse>();
expectTypeOf(readSql(Entry)`select id from entries where id = ${key}`).toEqualTypeOf<MayRefuse>();
expectTypeOf(readSql(Entry)`select id from entries where id = ${value}`).toEqualTypeOf<MayRefuse>();
expectTypeOf(
	readSql(Entry)`select id from entries where owner_id = ${entries.bucket.ownerId("alice")} or id = ${itemKey}`,
).toEqualTypeOf<MayRefuse>();

// @ts-expect-error A composite row key spans several columns, so it cannot be one parameter.
expectTypeOf(readSql(Entry)`select id from ledger where id = ${ledger.item(compositeId(["cash", 1]))}`).toBeObject();

// @ts-expect-error A single-column read cannot fail with MultiColumnKeyParameter, so there is nothing to catch.
Effect.catchTag(readSql(Entry)`select id from entries where owner_id = ${entries.bucket.ownerId("alice")}`, "MultiColumnKeyParameter", () =>
	Effect.succeed([]),
);

class Vault extends Context.Service<Vault, { readonly open: (sealed: string) => string }>()("@shivaedev/sql/Vault") {}
const Sealed = Schema.String.pipe(
	Schema.decodeTo(Schema.String, {
		decode: SchemaGetter.transformEffect((sealed: string) => Effect.map(Vault, ({ open }) => open(sealed))),
		encode: SchemaGetter.passthrough(),
	}),
);
expectTypeOf(readSql(Schema.Struct({ code: Sealed }))`select code from entries`).toEqualTypeOf<
	Effect.Effect<readonly { readonly code: string }[], SqlError | Schema.SchemaError, SqlClient.SqlClient | Vault>
>();
