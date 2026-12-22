import { Effect, Schema, SchemaAST } from "effect";
import type { BucketKey, Identity, ItemKey } from "#keys.ts";

const Codec: unique symbol = Symbol.for("@shivaedev/changes/storedValue/Codec");

// Only a key whose column stores another form than its value carries the codec, so every other key stays plain data.
export function codecMark(schema: Schema.Constraint | undefined) {
	return schema === undefined || SchemaAST.toEncoded(schema.ast) === SchemaAST.toType(schema.ast) ? {} : { [Codec]: schema.ast };
}

export function storedValue(key: (BucketKey | ItemKey) & { readonly [Codec]?: SchemaAST.AST }): Effect.Effect<unknown> {
	const value: Identity = key._tag === "Bucket" ? key.value : key.id;
	const codec = key[Codec];
	return codec === undefined ? Effect.succeed(value) : Effect.orDie(Schema.encodeUnknownEffect(Schema.make<Schema.Codec<unknown>>(codec))(value));
}
