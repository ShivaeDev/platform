import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { SessionUser } from "#identity.ts";
import { namesAsStored } from "#server/better-auth/namesAsStored.ts";
import { signInAccounts } from "#server/better-auth/signInAccounts.ts";
import { tableNames } from "#server/better-auth/tableNames.ts";
import { providerFailure } from "#server/providerFailure.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";

const OwnProfile = Schema.Struct({
	email: Schema.String,
	emailVerified: Schema.Boolean,
	hasPassword: Schema.Boolean,
	isGuest: Schema.Boolean,
	name: Schema.String,
});

export const ownProfile = Effect.fn("Identity.ownProfile")(function* () {
	const { id, recentSignIn = false } = yield* SessionUser;
	const { account, user } = yield* tableNames;
	const { mailsCodes = false } = yield* SessionPolicy;
	const sql = yield* SqlClient.SqlClient;
	const [profile] = yield* readSql(OwnProfile)`select u.${sql(user.name)} as name, u.${sql(user.email)} as email,
		u.${sql(user.emailVerified)} as "emailVerified",
		exists(select 1 from ${sql(account.table)} a where a.${sql(account.userId)} = u.id and a.${sql(account.providerId)} = 'credential'
			and a.${sql(account.password)} is not null) as "hasPassword",
		${user.isAnonymous === undefined ? sql`false` : sql`u.${sql(user.isAnonymous)} is true`} as "isGuest"
		from ${sql(user.table)} u where u.id = ${id}`.pipe(Effect.catch(providerFailure));
	if (profile === undefined) {
		return yield* new Unauthorized({ message: "You are signed out. Sign in and try again." });
	}
	return {
		...profile,
		hasPassword: profile.hasPassword && !mailsCodes,
		recentSignIn,
		signIns: yield* signInAccounts(id).pipe(Effect.catch(providerFailure)),
	};
}, namesAsStored);
