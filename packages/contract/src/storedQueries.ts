import { Effect, Schema } from "effect";
import { memoize } from "effect/Function";
import * as Atom from "effect/reactivity/Atom";
import type { QueryShape } from "#operation.ts";
import type { QueryStorage, StoredQuery } from "#QueryStorage.ts";

export interface OpenedQueryStorage {
	readonly entries: readonly StoredQuery[];
	readonly storage: QueryStorage;
	readonly user: string;
}

// An operation's schemas may need services, so each step is an Effect that the query runtime's services run. Building the codecs takes
// milliseconds on a phone, so only the queries a page opens pay for theirs.
export interface StoredForm<A> {
	readonly decode: (raw: string) => Effect.Effect<A, Schema.SchemaError, unknown>;
	readonly encode: (value: A) => Effect.Effect<string, Schema.SchemaError, unknown>;
	readonly key: Effect.Effect<string, Schema.SchemaError, unknown>;
}

export const storedQueries = Atom.keepAlive(Atom.make<OpenedQueryStorage | undefined>(undefined));

function jsonText<TSchema extends Schema.Top>(schema: TSchema) {
	return Schema.fromJsonString(Schema.toCodecJson(schema));
}

const storedCodecs = memoize((query: QueryShape) => ({
	decode: Schema.decodeUnknownEffect(jsonText(query.success)),
	encode: Schema.encodeUnknownEffect(jsonText(query.success)),
	payload: Schema.encodeUnknownEffect(jsonText(query.payload)),
}));

// What an admin reads is about other people, who may take it back, so it stays off the admin's device.
export function staysOffTheDevice(tag: string): boolean {
	return tag.startsWith("admin.");
}

export function storedForm(tag: string, query: QueryShape, value: unknown, subject: string | undefined): StoredForm<unknown> | undefined {
	if (staysOffTheDevice(tag)) {
		return undefined;
	}
	const { decode, encode, payload } = storedCodecs(query);
	return {
		decode,
		encode,
		key: Effect.map(payload(value), (encoded) => JSON.stringify([tag, encoded, subject ?? null])),
	};
}
