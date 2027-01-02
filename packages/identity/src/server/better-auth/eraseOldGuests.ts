import { DateTime, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { transact } from "@shivaedev/sql/transact.ts";
import { AccountDeletion } from "#server/AccountDeletion.ts";
import type { AuthSchemaDeclaration } from "#server/better-auth/define.ts";
import { tables } from "#server/better-auth/tables.ts";

const Guest = Schema.Struct({ email: Schema.String, id: Schema.String });

// Each guest goes in a transaction of their own, so one who cannot be erased keeps nobody else, and the next run tries again.
export const eraseOldGuests = Effect.fn("Identity.eraseOldGuests")(function* ({ options }: AuthSchemaDeclaration) {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const deletion = yield* AccountDeletion;
	const { user } = tables(options);
	if (user.isAnonymous === undefined) {
		return;
	}
	const dayAgo = DateTime.toDateUtc(DateTime.subtract(yield* DateTime.now, { days: 1 }));
	const old = yield* readSql(Guest)`select id, ${sql(user.email)} as email from ${sql(user.table)}
		where ${sql(user.isAnonymous)} and ${sql(user.createdAt)} <= ${dayAgo}`.pipe(Effect.provideService(SqlClient.SqlClient, sql));
	yield* Effect.forEach(
		old,
		(guest) => deletion.erase(guest).pipe(transact(), Effect.ignoreCause({ log: "Error", message: "A guest could not be erased" })),
		{ discard: true },
	);
});
