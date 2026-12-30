import { Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { AuthUnavailable, PreconditionFailed } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { AccountDeletionPolicy } from "#server/better-auth/AccountDeletionPolicy.ts";
import { guardLastAssigner } from "#server/better-auth/guardLastAssigner.ts";
import { namesAsStored } from "#server/better-auth/namesAsStored.ts";
import { tables } from "#server/better-auth/tables.ts";

const Departure = Schema.Struct({ others: Schema.Boolean, role: Schema.NullOr(Schema.String) });

// People own their data, so the last holder of AssignRoles may still leave an app nobody else uses; while others remain, the
// refusal asks them to hand the role over first rather than leave those users with no one who can assign roles.
export const guardSelfDeletion = Effect.fn("Identity.guardSelfDeletion")(function* (userId: string) {
	const { assigners, auth } = yield* AccountDeletionPolicy;
	if (assigners.length === 0) {
		return;
	}
	const sql = yield* SqlClient.SqlClient;
	const { user } = tables(auth.options);
	const departure = yield* readSql(Departure)`
		select ${sql(user.role)} as role, exists (select 1 from ${sql(user.table)} where id <> ${userId}) as others
		from ${sql(user.table)} where id = ${userId}`.pipe(
		Effect.flatMap(([row]) => Effect.fromNullishOr(row)),
		Effect.mapError(() => new AuthUnavailable({ message: "Could not delete the account" })),
	);
	if (!departure.others) {
		return;
	}
	yield* guardLastAssigner(auth.options, assigners, userId, departure.role).pipe(
		Effect.catchTag("LastRoleAssigner", () =>
			Effect.fail(new PreconditionFailed({ message: "You are the last person who can assign roles. Give that role to someone else first." })),
		),
	);
}, namesAsStored);
