import { DateTime, Effect, Option, Schema } from "effect";
import { Digest, SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import * as Hex from "effect/encoding/Hex";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { SessionUser } from "#identity.ts";
import { tableNames } from "#server/better-auth/tableNames.ts";
import { providerFailure } from "#server/providerFailure.ts";
import type { SessionPolicy } from "#server/SessionPolicy.ts";

export const COPY_PATH = "/api/auth/copy";
const LINK_LIFE = { minutes: 5 };
const LINK = "account-copy:";

type AuthTables = NonNullable<SessionPolicy["Service"]["authTables"]>;

const LinkOwner = Schema.Struct({ userId: Schema.String });

// The database gets only a digest, so whoever reads its tables or its logs cannot open a link.
const identifierOf = Effect.fnUntraced(function* (token: string) {
	const digest = yield* (yield* Digest.Digest).digest(Digest.sha256, new TextEncoder().encode(token));
	return `${LINK}${Hex.encode(digest)}`;
});

// An installed app hands the download to the phone's browser, which has no session there, so the link itself is the proof. It works once
// and for minutes, and it goes with the account, because Better Auth's codes that hold a person's id do.
export const createCopyLink = Effect.fn("Identity.createCopyLink")(function* () {
	const { id } = yield* SessionUser;
	const { verification } = yield* tableNames;
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const random = yield* SecureRandom.SecureRandom;
	return yield* Effect.gen(function* () {
		const token = Base64Url.encode(yield* random.randomBytes(32));
		const now = yield* DateTime.now;
		const created = DateTime.toDateUtc(now);
		const columns = [verification.identifier, verification.value, verification.expiresAt, verification.createdAt, verification.updatedAt].map(
			(column) => sql`${sql(column)}`,
		);
		yield* sql`insert into ${sql(verification.table)} (id, ${sql.csv(columns)})
			values (gen_random_uuid(), ${yield* identifierOf(token)}, ${id}, ${DateTime.toDateUtc(DateTime.add(now, LINK_LIFE))}, ${created}, ${created})`;
		return `${COPY_PATH}/${token}`;
	}).pipe(Effect.catch(providerFailure));
});

export const redeemCopyLink = Effect.fn("Identity.redeemCopyLink")(function* ({ verification }: AuthTables, token: string) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const now = DateTime.toDateUtc(yield* DateTime.now);
	const [link] = yield* readSql(LinkOwner)`delete from ${sql(verification.table)}
		where ${sql(verification.identifier)} = ${yield* identifierOf(token)} and ${sql(verification.expiresAt)} > ${now}
		returning ${sql(verification.value)} as "userId"`.pipe(Effect.provideService(SqlClient.SqlClient, sql));
	return Option.map(Option.fromNullishOr(link), ({ userId }) => userId);
});

export const endCopyLinks = Effect.fn("Identity.endCopyLinks")(function* ({ verification }: AuthTables, userId: string) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	yield* sql`delete from ${sql(verification.table)}
		where ${sql(verification.value)} = ${userId} and starts_with(${sql(verification.identifier)}, ${LINK})`;
});
