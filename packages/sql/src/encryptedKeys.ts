import { Effect, Schema } from "effect";
import type { Model } from "effect/schema";
import type { SqlClient } from "effect/sql";
import { declaredBuckets } from "@shivaedev/changes/buckets.ts";
import { ColumnKey } from "#ColumnKey.ts";
import { EncryptedKeyError, ServerOnlyKeyError } from "#repositoryCollection.ts";
import { serverOnlyStored } from "#serverOnly.ts";

export const ENCRYPTED = "@shivaedev/sql/encrypted";

export function isEncrypted(field: Schema.Constraint) {
	return Schema.resolveAnnotations(field)?.[ENCRYPTED] === true;
}

// An encrypted field decodes with the column key, and its sealed bytes differ on every write, so no filter can name it.
type Sealed<TField> = TField extends { readonly DecodingServices: infer TServices }
	? unknown extends TServices
		? false
		: ColumnKey extends TServices
			? true
			: false
	: false;
export type Filterable<TModel extends Model.Any, TField> = TField extends keyof TModel["fields"]
	? Sealed<TModel["fields"][TField]> extends true
		? never
		: TField
	: TField;

// A model with an encrypted field needs the column key on every read and write, so its repository loads the key while it is built and a host dies at startup without it.
type HasSealed<TModel extends Model.Any> = true extends {
	[TField in keyof TModel["fields"]]: Sealed<TModel["fields"][TField]>;
}[keyof TModel["fields"]]
	? true
	: false;
export type RepositoryBuild<TModel extends Model.Any, TShape> = Effect.Effect<
	TShape,
	never,
	SqlClient.SqlClient | (HasSealed<TModel> extends true ? ColumnKey : never)
>;

export const refuseKeyFields = Effect.fnUntraced(function* (
	tableName: string,
	fields: Schema.Struct.Fields,
	keys: {
		readonly conflictColumns: readonly string[] | undefined;
		readonly idColumns: readonly string[];
	},
) {
	const announced = [...keys.idColumns, ...declaredBuckets(fields).map(({ field }) => field)];
	function refused(columns: readonly string[], matches: (field: Schema.Constraint) => boolean) {
		return [...new Set(columns)].filter((column) => fields[column] !== undefined && matches(fields[column]));
	}
	const serverOnly = refused(announced, (field) => serverOnlyStored(field) !== undefined);
	if (serverOnly.length > 0) {
		return yield* Effect.die(new ServerOnlyKeyError({ fields: serverOnly, tableName }));
	}
	const encrypted = refused([...announced, ...(keys.conflictColumns ?? [])], isEncrypted);
	if (encrypted.length > 0) {
		return yield* Effect.die(new EncryptedKeyError({ fields: encrypted, tableName }));
	}
});

export const loadColumnKeyFor = Effect.fnUntraced(function* (fields: Schema.Struct.Fields) {
	if (Object.values(fields).some(isEncrypted)) {
		yield* yield* ColumnKey;
	}
});
