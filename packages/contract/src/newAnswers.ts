import { Effect, Schema } from "effect";
import { Digest } from "effect/crypto";
import type { QueryResult, QueryUnchanged } from "#queryUpdate.ts";
import type { QueryRequest } from "#serverMetadata.ts";

interface Answers {
	readonly compare: (value: unknown) => Effect.Effect<QueryResult | QueryUnchanged>;
	readonly forget: () => void;
}

// Keeps a hash of the last answer rather than the answer, so an open query costs the server little memory.
export function newAnswers(request: QueryRequest): Answers;
export function newAnswers({ query }: QueryRequest) {
	const encode = Schema.encodeUnknownEffect(Schema.toCodecJson(query.success));
	let last: string | undefined;
	return {
		compare: Effect.fnUntraced(function* (value: unknown) {
			const encoded = yield* Effect.orDie(encode(value));
			const digest = yield* Digest.Digest.pipe(Effect.provide(Digest.layerWebCrypto));
			const hash = yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(JSON.stringify(encoded)));
			if (hash === last) {
				return { _tag: "Unchanged", queryIndex: 0 } satisfies QueryUnchanged;
			}
			last = hash;
			return { _tag: "Result", query: query.name, queryIndex: 0, value } satisfies QueryResult;
		}),
		forget: () => {
			last = undefined;
		},
	};
}
