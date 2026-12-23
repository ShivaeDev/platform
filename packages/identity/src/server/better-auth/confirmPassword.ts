import type { BetterAuthOptions } from "better-auth";
import { Effect, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { BadRequest, PreconditionFailed } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { SessionUser } from "#identity.ts";
import { passwordMatches } from "#server/better-auth/adapters/passwordMatches.ts";
import { authTable } from "#server/better-auth/tables.ts";

// Better Auth's own limit when the options set none; a longer input is refused before it reaches the hash.
const MAX_PASSWORD_LENGTH = 128;

const Credential = Schema.Struct({ password: Schema.String });

export const confirmPassword = Effect.fn("Identity.confirmPassword")(function* (options: BetterAuthOptions, password: Redacted.Redacted<string>) {
	const { id: userId } = yield* SessionUser;
	const account = authTable(options, "account");
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	const [stored, providerId, owner] = [sql(account.column("password")), sql(account.column("providerId")), sql(account.column("userId"))];
	const [credential] = yield* readSql(Credential)`select ${stored} as password from ${sql(account.table)}
		where ${owner} = ${userId} and ${providerId} = 'credential' and ${stored} is not null`.pipe(Effect.provideService(SqlClient.SqlClient, sql));
	if (credential === undefined) {
		return yield* new PreconditionFailed({ message: "This account has no password to confirm its deletion with." });
	}
	const maximum = options.emailAndPassword?.maxPasswordLength ?? MAX_PASSWORD_LENGTH;
	const length = Redacted.value(password).length;
	if (length === 0 || length > maximum) {
		return yield* new BadRequest({ field: "password", message: "Enter your current password." });
	}
	if (!(yield* passwordMatches(options, credential.password, password))) {
		return yield* new BadRequest({ field: "password", message: "The password is incorrect." });
	}
});
