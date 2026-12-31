import { Context, type Effect, Option, Schema } from "effect";
import { Permission } from "@shivaedev/access/permission.ts";
import type { AuthUnavailable, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
export class RequestId extends Context.Service<RequestId, string>()("@shivaedev/identity/RequestId") {}
export interface IdentityValue {
	readonly id: string;
}
export class Identity extends Context.Service<Identity, IdentityValue>()("@shivaedev/identity/Identity") {}
// The session of a request, and none for a program with a token or for the app's own work. The id opens nothing.
export const CurrentSession = Context.Reference<Option.Option<string>>("@shivaedev/identity/CurrentSession", { defaultValue: Option.none });
export class OptionalIdentity extends Context.Service<OptionalIdentity, Option.Option<IdentityValue>>()("@shivaedev/identity/OptionalIdentity") {}
export interface ProviderAccountValue {
	readonly accountId: string;
	readonly providerId: string;
}
export const SessionUserSchema = Schema.Struct({
	email: Schema.String,
	emailVerified: Schema.Boolean,
	id: Schema.String,
	name: Schema.String,
	permissions: Schema.optionalKey(Schema.Array(Permission)),
	recentSignIn: Schema.optionalKey(Schema.Boolean),
	role: Schema.optional(Schema.NullOr(Schema.String)),
});
export type SessionUserValue = typeof SessionUserSchema.Type;
export class SessionUser extends Context.Service<SessionUser, SessionUserValue>()("@shivaedev/identity/SessionUser") {}
export interface SessionUserWithProviderAccountsValue extends SessionUserValue {
	readonly providerAccounts: Effect.Effect<readonly ProviderAccountValue[], AuthUnavailable | Unauthorized>;
}
export class SessionUserWithProviderAccounts extends Context.Service<SessionUserWithProviderAccounts, SessionUserWithProviderAccountsValue>()(
	"@shivaedev/identity/SessionUserWithProviderAccounts",
) {}
