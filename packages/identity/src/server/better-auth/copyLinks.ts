import { DateTime, Effect, Option, Schema } from "effect";
import { SecureRandom } from "effect/crypto";
import * as Base64Url from "effect/encoding/Base64Url";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { SessionUser } from "#identity.ts";
import { tableNames } from "#server/better-auth/tableNames.ts";
import { providerFailure } from "#server/providerFailure.ts";
import type { SessionPolicy } from "#server/SessionPolicy.ts";

export const COPY_PATH = "/api/auth/copy";
const LINK_LIFE = { minutes: 5 };

type AuthTables = NonNullable<SessionPolicy["Service"]["authTables"]>;

const LinkOwner = Schema.Struct({ userId: Schema.String });

// The table keeps a digest, so whoever reads it cannot open a link.
function identifierOf(token: string) {
	return Effect.map(SqlClient.SqlClient, (sql) => sql`'account-copy:' || encode(sha256(convert_to(${token}, 'UTF8')), 'hex')`);
}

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
