import type { BetterAuthOptions } from "better-auth";
import { Effect, Redacted, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { BadRequest, PreconditionFailed } from "@shivaedev/errors/taxonomy.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { SessionUser } from "#identity.ts";
import type { DeletionProof } from "#server/AccountDeletion.ts";
import { passwordMatches } from "#server/better-auth/adapters/passwordMatches.ts";
import { namesAsStored } from "#server/better-auth/namesAsStored.ts";
import { authTable } from "#server/better-auth/tables.ts";

// Better Auth's own limit when the options set none; a longer input is refused before it reaches the hash.
const MAX_PASSWORD_LENGTH = 128;

const Credential = Schema.Struct({ password: Schema.String });

export const confirmDeletion = Effect.fn("Identity.confirmDeletion")(function* (
	options: BetterAuthOptions,
	{ email = "", password = Redacted.make("") }: DeletionProof,
) {
	const { email: ownEmail, id: userId, recentSignIn } = yield* SessionUser;
	const account = authTable(options, "account");
	const sql = yield* SqlClient.SqlClient;
	const [stored, providerId, owner] = [sql(account.column("password")), sql(account.column("providerId")), sql(account.column("userId"))];
	const [credential] = yield* readSql(Credential)`select ${stored} as password from ${sql(account.table)}
		where ${owner} = ${userId} and ${providerId} = 'credential' and ${stored} is not null`;
	if (credential === undefined || options.emailAndPassword?.enabled !== true) {
		// The address shows that the person means it, and the sign-in shows who they are, as a password does.
		if (recentSignIn !== true) {
			return yield* new PreconditionFailed({ message: "Sign in again before you delete your account." });
		}
		if (email.trim().toLowerCase() === ownEmail.toLowerCase()) {
			return;
		}
		return yield* new BadRequest({ field: "email", message: `Enter ${ownEmail} to delete your account.` });
	}
	const maximum = options.emailAndPassword?.maxPasswordLength ?? MAX_PASSWORD_LENGTH;
	const length = Redacted.value(password).length;
	if (length === 0 || length > maximum) {
		return yield* new BadRequest({ field: "password", message: "Enter your current password." });
	}
	if (!(yield* passwordMatches(options, credential.password, password))) {
		return yield* new BadRequest({ field: "password", message: "The password is incorrect." });
	}
}, namesAsStored);
