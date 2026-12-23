import { Hash, Schema, SchemaAST } from "effect";
import type { SingleColumnItemKey } from "#compositeKeys.ts";
import { Composite, CompositeId, type CompositeItemKey, codecMark, isCompositeId } from "#compositeKeys.ts";

export type Identity = string | number;

export function isBucketSchema(schema: Schema.Constraint): boolean {
	function supported(ast: SchemaAST.AST): boolean {
		switch (ast._tag) {
			case "String":
			case "Number":
			case "TemplateLiteral":
			case "Enum":
			case "Null":
			case "Undefined":
			case "Void":
			case "Never":
				return true;
			case "Literal":
				return typeof ast.literal === "string" || typeof ast.literal === "number";
			case "Union":
				return ast.types.every(supported);
			case "Suspend":
				return supported(SchemaAST.toType(ast.thunk()));
			default:
				return false;
		}
	}
	return supported(SchemaAST.toType(schema.ast));
}

export function compositeId(values: readonly unknown[]): CompositeId {
	return CompositeId(JSON.stringify(values, (_key, value: unknown) => (typeof value === "bigint" ? String(value) : value)));
}

export function recordKey(name: string, id: unknown): string {
	const identity = typeof id === "string" || typeof id === "number" || typeof id === "bigint" || typeof id === "boolean" ? String(id) : Hash.hash(id);
	return `${name}:${identity}`;
}

export interface ListKey<TName extends string = string> {
	readonly _tag: "List";
	readonly collection: TName;
}

export interface ItemKey<TName extends string = string> {
	readonly _tag: "Item";
	readonly collection: TName;
	readonly id: Identity;
}

export interface BucketKey<TName extends string = string> {
	readonly _tag: "Bucket";
	readonly collection: TName;
	readonly field: string;
	readonly value: Identity;
}
export type Key = ListKey | ItemKey | BucketKey;

export const Key = Schema.Union([
	Schema.Struct({
		_tag: Schema.Literal("Bucket"),
		collection: Schema.String,
		field: Schema.String,
		value: Schema.Union([Schema.String, Schema.Number]),
	}),
	Schema.Struct({ _tag: Schema.Literal("List"), collection: Schema.String }),
	Schema.Struct({ _tag: Schema.Literal("Item"), collection: Schema.String, id: Schema.Union([Schema.String, Schema.Number]) }),
]);

type BucketFields = Readonly<Record<string, Schema.Top & { readonly Type: Identity }>>;
export interface Collection<TName extends string, TId extends Identity, TFields extends BucketFields = Record<never, never>> {
	readonly bucket: { readonly [TField in keyof TFields]: (value: TFields[TField]["Type"]) => BucketKey<TName> };
	readonly item: {
		(id: string extends TId ? CompositeId : never): CompositeItemKey<TName>;
		(id: TId): [TId] extends [number] ? SingleColumnItemKey<TName> : ItemKey<TName>;
	};
	readonly list: ListKey<TName>;
	readonly name: TName;
}

export function collection<
	const TName extends string,
	TId extends Schema.Top & { readonly Type: Identity },
	const TFields extends BucketFields = Record<never, never>,
>(name: TName, _id: TId, fields?: TFields): Collection<TName, TId["Type"], TFields>;
export function collection(name: string, id: Schema.Top, fields: BucketFields = {}) {
	return {
		bucket: Object.fromEntries(
			Object.entries(fields).map(([field, schema]) => [
				field,
				(value: Identity): BucketKey => ({ _tag: "Bucket", collection: name, field, value, ...codecMark(schema) }),
			]),
		),
		item: (value: Identity): ItemKey | CompositeItemKey => ({
			_tag: "Item",
			collection: name,
			id: value,
			...(isCompositeId(value) ? { [Composite]: true } : codecMark(id)),
		}),
		list: { _tag: "List", collection: name },
		name,
	};
}

function own(key: Key): string {
	switch (key._tag) {
		case "List":
			return key.collection;
		case "Item":
			return recordKey(key.collection, key.id);
		case "Bucket":
			return JSON.stringify(["bucket", key.collection, key.field, key.value]);
	}
}

export function readKeys(keys: readonly Key[]): readonly string[] {
	return [...new Set(keys.flatMap((key) => (key._tag === "List" ? [own(key)] : [own(key), `${key.collection}:*`])))];
}

export function invalidationKeys(keys: readonly Key[]): readonly string[] {
	const everyRead = keys.flatMap((key) => (key._tag === "List" ? [`${key.collection}:*`] : []));
	return [...new Set([...keys.flatMap((key) => (key._tag === "Item" ? [own(key), key.collection] : [own(key)])), ...everyRead])];
}
