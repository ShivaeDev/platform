import { Context, type Effect, type Redacted, type Schema } from "effect";
import type { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import type { AuthUnavailable, BadRequest, PreconditionFailed, TooManyRequests } from "@shivaedev/errors/taxonomy.ts";
import type { SessionUser } from "#identity.ts";

// The password when the account has one. An account without a password names its own address, which shows that the person means it, and needs a recent sign-in.
export interface DeletionProof {
	readonly email?: string;
	readonly password?: Redacted.Redacted<string>;
}

// The account module's port, so the module stays free of the provider that implements the deletion. erase runs inside the caller's
// transaction and checks nothing: the caller has already decided that this account goes.
export class AccountDeletion extends Context.Service<
	AccountDeletion,
	{
		readonly delete: (
			proof: DeletionProof,
		) => Effect.Effect<void, AuthUnavailable | BadRequest | PreconditionFailed | Schema.SchemaError | SqlError | TooManyRequests, SessionUser>;
		readonly erase: (user: {
			readonly email: string;
			readonly id: string;
		}) => Effect.Effect<void, AuthUnavailable | Schema.SchemaError | SqlError, SqlClient.SqlClient>;
	}
>()("@shivaedev/identity/AccountDeletion") {}
