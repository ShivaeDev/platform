import { Effect, Redacted } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { digestOf } from "#server/personal-tokens/digestOf.ts";
import { TokenPrefix } from "#server/personal-tokens/Prefix.ts";
import { PersonalTokenRows } from "#server/personal-tokens/Rows.ts";

const TOKEN_BYTES = 32;

export const create = Effect.fn("PersonalTokenStore.create")(function* (owner: string, name: string) {
	const random = yield* SecureRandom.SecureRandom;
	const token = `${yield* TokenPrefix}${Base64Url.encode(yield* random.randomBytes(TOKEN_BYTES))}`;
	const digest = Redacted.make(yield* digestOf(token));
	yield* (yield* PersonalTokenRows).insertVoid({ digest, id: yield* random.uuidV4(), name, owner, usedAt: null });
	return token;
});
