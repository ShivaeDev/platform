import { Effect, Schema, type SchemaAST } from "effect";
import { Codec } from "@shivaedev/changes/compositeKeys.ts";
import type { BucketKey, ItemKey } from "@shivaedev/changes/keys.ts";

export function storedKeyValue(key: (BucketKey | ItemKey) & { readonly [Codec]?: SchemaAST.AST }): Effect.Effect<unknown> {
	const value = key._tag === "Bucket" ? key.value : key.id;
	const codec = key[Codec];
	return codec === undefined ? Effect.succeed(value) : Effect.orDie(Schema.encodeUnknownEffect(Schema.make<Schema.Codec<unknown>>(codec))(value));
}
