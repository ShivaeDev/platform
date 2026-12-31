import { DateTime, Effect, Option, Redacted, Schema } from "effect";
import { Digest, SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";
import { TokenPrefix } from "#server/personal-tokens/Prefix.ts";

const TOKEN_BYTES = 32;

class StoredToken extends Model.Class<StoredToken>("PersonalToken")({
	createdAt: Model.DateTimeInsertFromDate,
	digest: serverOnly(Schema.String),
	id: Schema.String,
	name: Schema.String,
	// A new password ends a person's tokens as it ends the programs they connected.
	owner: owner(bucket(Schema.String), { device: true }),
	usedAt: Schema.NullOr(Schema.DateTimeUtcFromDate),
}) {}

const TokenOwner = Schema.Struct({ owner: Schema.String });

const personalTokens = collection("identity_personal_tokens", Schema.String, { owner: Schema.String });

const initialize = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const digest = yield* Digest.Digest;
	const random = yield* SecureRandom.SecureRandom;
	const prefix = yield* TokenPrefix;
	const rows = yield* makeRepository(StoredToken, { collection: personalTokens });
	// The table keeps a digest, so whoever reads it or its logs cannot act as anybody.
	function digestOf(token: string) {
		return digest.digestHex(Digest.sha256, new TextEncoder().encode(token));
	}
	const create = Effect.fn("PersonalTokenRows.create")(function* (tokenOwner: string, name: string) {
		const token = `${prefix}${Base64Url.encode(yield* random.randomBytes(TOKEN_BYTES))}`;
		yield* rows.insertVoid({
			digest: Redacted.make(yield* digestOf(token)),
			id: yield* random.uuidV4(),
			name,
			owner: tokenOwner,
			usedAt: null,
		});
		return token;
	});
	const ofOwner = Effect.fn("PersonalTokenRows.ofOwner")(function* (tokenOwner: string) {
		return yield* rows.findMany({
			orderBy: { direction: "desc", field: "createdAt" },
			select: ["id", "name", "createdAt", "usedAt"],
			where: { owner: tokenOwner },
		});
	});
	const revoke = Effect.fn("PersonalTokenRows.revoke")(function* (tokenOwner: string, id: string) {
		yield* rows.delete({ id, owner: tokenOwner });
	});
	const use = Effect.fn("PersonalTokenRows.use")(function* (token: string) {
		const [used] = yield* readSql(TokenOwner)`update identity_personal_tokens set used_at = ${DateTime.toDateUtc(yield* DateTime.now)}
			where ${anyone} and digest = ${yield* digestOf(token)} returning owner`.pipe(Effect.provideService(SqlClient.SqlClient, sql));
		return Option.map(Option.fromUndefinedOr(used), (row) => row.owner);
	});
	return { create, ofOwner, recognizes: (token: string) => token.startsWith(prefix), revoke, use };
});

export const PersonalTokenRows = defineRepository({ id: "@shivaedev/identity/PersonalTokenRows", initialize });
