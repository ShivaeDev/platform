import { Context, Effect, Schema, SchemaGetter } from "effect";
import type { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { expectTypeOf } from "vitest";
import { readSql } from "#readSql.ts";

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
