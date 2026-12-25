import { Brand, Option, Schema, SchemaAST } from "effect";
import type { Identity, ItemKey, Key } from "#keys.ts";

export const Composite: unique symbol = Symbol.for("@shivaedev/changes/compositeKeys/Composite");
export const Codec: unique symbol = Symbol.for("@shivaedev/changes/compositeKeys/Codec");

export function codecMark(schema: Schema.Constraint | undefined): { readonly [Codec]?: SchemaAST.AST } {
	return schema === undefined || SchemaAST.toEncoded(schema.ast) === SchemaAST.toType(schema.ast) ? {} : { [Codec]: schema.ast };
}

export type CompositeId = Brand.Branded<string, "CompositeId">;
export const CompositeId = Brand.nominal<CompositeId>();

export function isComposite(key: Key): key is ItemKey & { readonly [Composite]: true } {
	return Composite in key;
}

const IdParts = Schema.fromJsonString(Schema.Array(Schema.Unknown));

// A composite id arrives as a plain string, so only its exact compositeId spelling identifies it.
export function isCompositeId(id: Identity): boolean {
	if (typeof id !== "string" || !id.startsWith("[")) {
		return false;
	}
	const parts = Schema.decodeUnknownOption(IdParts)(id);
	return Option.isSome(parts) && parts.value.length > 1 && JSON.stringify(parts.value) === id;
}
