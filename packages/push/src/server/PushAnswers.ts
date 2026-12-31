import { type DateTime, Effect, Option, Schema } from "effect";
import { Digest } from "effect/crypto";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

class PushAnswer extends Model.Class<PushAnswer>("PushAnswer")({
	data: Schema.String,
	expiresAt: Schema.Date,
	id: Schema.String,
	owner: owner(Schema.String),
	usedAt: Schema.NullOr(Schema.Date),
}) {}

const Claimed = Schema.Struct({ data: Schema.String, owner: Schema.String });

const initialize = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const digest = yield* Digest.Digest;
	// The table keeps a digest of each answer token, so reading the table does not hand out the capability the token is.
	function answerId(token: string) {
		return digest.digestHex(Digest.sha256, new TextEncoder().encode(token));
	}
	const rows = yield* makeRepository(PushAnswer, { tableName: "push_answers" });
	const create = Effect.fn("PushAnswers.create")(function* (token: string, answerOwner: string, data: string, expiresAt: DateTime.Utc) {
		yield* rows.insertVoid({ data, expiresAt: new Date(expiresAt.epochMilliseconds), id: yield* answerId(token), owner: answerOwner, usedAt: null });
	});
	// One statement takes the answer, so two taps racing on the same token cannot both run the app's handler.
	const claim = Effect.fn("PushAnswers.claim")(function* (token: string, now: DateTime.Utc) {
		const at = new Date(now.epochMilliseconds);
		const claimed = yield* sql`update push_answers set used_at = ${at}
			where ${anyone} and id = ${yield* answerId(token)} and used_at is null and expires_at > ${at}
			returning owner, data`.pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Claimed))));
		return Option.fromUndefinedOr(claimed[0]);
	});
	const prune = Effect.fn("PushAnswers.prune")(function* (answerOwner: string, now: DateTime.Utc) {
		yield* rows.delete({ expiresAt: { lte: new Date(now.epochMilliseconds) }, owner: answerOwner });
	});
	return { claim, create, prune };
});

export const PushAnswers = defineRepository({ id: "@shivaedev/push/PushAnswers", initialize });
