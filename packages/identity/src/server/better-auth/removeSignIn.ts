import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { NotFound, PreconditionFailed } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { invalidateOnCommit, transact } from "@shivaedev/sql/transact.ts";
import { SessionUser } from "#identity.ts";
import { namesAsStored } from "#server/better-auth/namesAsStored.ts";
import { ownProfile } from "#server/better-auth/ownProfile.ts";
import { tableNames } from "#server/better-auth/tableNames.ts";
import { providerFailure } from "#server/providerFailure.ts";
import { SessionPolicy } from "#server/SessionPolicy.ts";
import { userKeys } from "#users.ts";

const Locked = Schema.Struct({ id: Schema.String });

export const removeSignIn = Effect.fn("Identity.removeSignIn")(function* (accountId: string) {
	const { id: userId } = yield* SessionUser;
	const { account, user } = yield* tableNames;
	const { mailsCodes = false } = yield* SessionPolicy;
	const sql = yield* SqlClient.SqlClient;
	yield* Effect.gen(function* () {
		// Two devices that each remove another way would otherwise both see the other one still there.
		yield* readSql(Locked)`select id from ${sql(user.table)} where id = ${userId} for update`;
		const { hasPassword, signIns } = yield* ownProfile();
		if (!signIns.some(({ id }) => id === accountId)) {
			return yield* new NotFound({ message: "This way to sign in is already removed." });
		}
		if (!(hasPassword || mailsCodes) && signIns.length === 1) {
			return yield* new PreconditionFailed({ message: "This is your only way to sign in. Add another one before you remove it." });
		}
		yield* sql`delete from ${sql(account.table)} where id = ${accountId} and ${sql(account.userId)} = ${userId}`;
		yield* invalidateOnCommit([userKeys.item(userId)]);
	}).pipe(transact(), Effect.catchTags({ SchemaError: providerFailure, SqlError: providerFailure }));
}, namesAsStored);
