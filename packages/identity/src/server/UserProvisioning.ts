import { Context, type Effect, type Redacted } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import type { SessionUserValue } from "#identity.ts";

type ProvisionedUser = Pick<SessionUserValue, "id" | "email" | "name"> & { readonly emailVerified: boolean };

export interface PasswordUser {
	readonly email: string;
	readonly name: string;
	// Left out where people sign in with a code, because nobody has a password there.
	readonly password?: Redacted.Redacted<string>;
}

export class UserProvisioning extends Context.Service<
	UserProvisioning,
	{
		// Somebody made up for a guest to meet. Nobody can sign in as them or write to them, and they leave as every guest does.
		readonly createGuest: (name: string) => Effect.Effect<ProvisionedUser, AuthUnavailable>;
		readonly findOrCreateUser: (user: PasswordUser) => Effect.Effect<ProvisionedUser, AuthUnavailable>;
	}
>()("@shivaedev/identity/UserProvisioning") {}
