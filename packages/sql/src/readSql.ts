import { Data, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { type Composite, type CompositeItemKey, isComposite } from "@shivaedev/changes/compositeKeys.ts";
import { type BucketKey, type ItemKey, Key, recordKey } from "@shivaedev/changes/keys.ts";
import { recordRead } from "@shivaedev/changes/readRecorder.ts";
import { storedKeyValue } from "#storedKeyValue.ts";

export class MultiColumnKeyParameter extends Data.TaggedError("MultiColumnKeyParameter")<{
	readonly key: CompositeItemKey;
}> {
	override get message() {
		return `readSql cannot bind the composite row ${recordKey(this.key.collection, this.key.id)} as one parameter, because it spans several columns. Bind each column's value and declare the key in the query's reads.`;
	}
}

type Refused<TArgs extends readonly unknown[]> = {
	readonly [TIndex in keyof TArgs]: TArgs[TIndex] extends { readonly [Composite]: true }
		? "A composite row key spans several columns, so it cannot be one parameter"
		: TArgs[TIndex];
};

type MayBindMultiColumn<TArg> = 0 extends 1 & TArg ? true : unknown extends TArg ? true : TArg extends unknown ? MemberMayBind<TArg> : never;

// Only a single-column row key type carries the mark's key, so a plain one may hide a composite.
type MemberMayBind<TMember> = typeof Composite extends keyof TMember
	? TMember extends { readonly [Composite]?: infer TMark }
		? [TMark] extends [false | undefined]
			? false
			: true
		: true
	: TMember extends { readonly _tag: infer TTag }
		? "Item" extends TTag
			? true
			: false
		: ItemKey extends TMember
			? true
			: false;

type SingleColumn<TArgs extends readonly unknown[]> = {
	readonly [TIndex in keyof TArgs]: true extends MayBindMultiColumn<TArgs[TIndex]> ? never : TArgs[TIndex];
};

const isKey = Schema.is(Key);

function isReadKey(value: unknown): value is BucketKey | ItemKey {
	return isKey(value) && value._tag !== "List";
}

const readMarked = Effect.fn("Sql.readMarked")(function* (strings: TemplateStringsArray, args: readonly unknown[]) {
	const keys = args.filter(isReadKey);
	const multiColumn = keys.find(isComposite);
	if (multiColumn !== undefined) {
		return yield* new MultiColumnKeyParameter({ key: multiColumn });
	}
	const sql = yield* SqlClient.SqlClient;
	yield* recordRead(keys, { inferred: true });
	return yield* sql(strings, ...(yield* Effect.forEach(args, (arg) => (isReadKey(arg) ? storedKeyValue(arg) : Effect.succeed(arg)))));
});

export function readSql<TRow extends Schema.Constraint>(row: TRow) {
	const decode = Schema.decodeUnknownEffect(Schema.Array(row));
	type Rows<E> = Effect.Effect<readonly TRow["Type"][], SqlError | Schema.SchemaError | E, SqlClient.SqlClient | TRow["DecodingServices"]>;
	function read<const TArgs extends readonly unknown[]>(strings: TemplateStringsArray, ...args: TArgs & SingleColumn<TArgs>): Rows<never>;
	function read<const TArgs extends readonly unknown[]>(
		strings: TemplateStringsArray,
		...args: TArgs & Refused<TArgs>
	): Rows<MultiColumnKeyParameter>;
	function read(strings: TemplateStringsArray, ...args: readonly unknown[]) {
		return Effect.flatMap(readMarked(strings, args), decode);
	}
	return read;
}
