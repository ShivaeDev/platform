import type { BetterAuthOptions } from "better-auth";
import type { AccessPolicy, RoleSet } from "@shivaedev/access/roleSet.ts";
import type { BesideOptions } from "#server/better-auth/BesideOptions.ts";
import { type Guests, guestOptions } from "#server/better-auth/guestOptions.ts";
import type { MisusedCodes } from "#server/better-auth/misusedCodes.ts";
import type { SignInWays } from "#server/better-auth/SignInWays.ts";

// The secret comes from BETTER_AUTH_SECRET, and the trusted origins from the mount's browser origin policy, so neither is declared here. Every client of the platform reaches auth at /api/auth, so no path is either.
// Sessions live in the application's PostgreSQL alone, so a revoked one is refused at its next request. Better Auth keeps its cookie cache off unless an option turns it on. A new password always ends every session, since a thief may hold one. `signUp: false` beside the options closes every way to an account, and not only the one with a password. An address changes only through the link that was sent to it, or a link to the old one would speak for the new one.
interface MountManaged extends BesideOptions {
	readonly basePath?: never;
	readonly database?: never;
	readonly emailAndPassword?: { readonly disableSignUp?: never; readonly revokeSessionsOnPasswordReset?: never } | undefined;
	readonly secondaryStorage?: never;
	readonly secret?: never;
	readonly session?: { readonly cookieCache?: never; readonly expiresIn?: never };
	readonly trustedOrigins?: never;
	readonly user?: { readonly changeEmail?: { readonly updateEmailWithoutVerification?: never } };
}

export type AuthDeclaration<TOptions extends BetterAuthOptions = DeclaredOptions> = SignInWays & {
	readonly options: TOptions & MountManaged;
} & (
		| { readonly defaultRole?: undefined; readonly guests?: undefined; readonly roles?: undefined }
		| { readonly defaultRole: string; readonly guests?: Guests | undefined; readonly roles: RoleSet }
	);

type BetterAuthUser = NonNullable<BetterAuthOptions["user"]>;

export type DeclaredOptions = Omit<BetterAuthOptions, keyof MountManaged> & {
	readonly emailAndPassword?: Omit<NonNullable<BetterAuthOptions["emailAndPassword"]>, "disableSignUp" | "revokeSessionsOnPasswordReset"> | undefined;
	readonly session?: Omit<NonNullable<BetterAuthOptions["session"]>, "cookieCache" | "expiresIn">;
	readonly user?: Omit<BetterAuthUser, "changeEmail"> & {
		readonly changeEmail?: Omit<NonNullable<BetterAuthUser["changeEmail"]>, "updateEmailWithoutVerification">;
	};
};

// defineAuth returns the options exactly as declared, without the refused keys its parameter adds: Better Auth infers `Auth<never>` from options that carry them, so a spread of the declared options would type the mounted instance as never. What is wrong with `codes` stands at `codes`, since a condition on `options` would take part in how Better Auth's own options are inferred.
export interface DefinedAuth<TOptions extends BetterAuthOptions = DeclaredOptions, TCodes extends true | undefined = true | undefined>
	extends SignInWays {
	readonly codes?: TCodes;
	readonly defaultRole?: undefined;
	readonly guests?: undefined;
	readonly options: TOptions;
	readonly roles?: undefined;
}

export interface RoleAuthDeclaration<
	TRole extends string,
	TOptions extends BetterAuthOptions = DeclaredOptions,
	TCodes extends true | undefined = true | undefined,
> extends SignInWays {
	readonly codes?: TCodes;
	readonly defaultRole: TRole;
	readonly guests?: Guests<TRole> | undefined;
	readonly options: TOptions;
	readonly roles: AccessPolicy<TRole>;
}

export interface AuthSchemaDeclaration {
	readonly defaultRole?: string | undefined;
	readonly guests?: Guests | undefined;
	readonly options: Omit<BetterAuthOptions, "database" | "secondaryStorage">;
}

export function storedRole(auth: AuthSchemaDeclaration) {
	return auth.defaultRole === undefined ? undefined : { defaultRole: auth.defaultRole };
}

export interface RoleTables<TRole extends string> {
	readonly guests?: Guests | undefined;
	readonly options?: BetterAuthOptions | undefined;
	readonly roles: Pick<AccessPolicy<TRole>, "holders" | "Role">;
}

type Roles<TRole extends string> =
	| { readonly defaultRole?: undefined; readonly guests?: undefined; readonly roles?: undefined }
	| { readonly defaultRole: NoInfer<TRole>; readonly guests?: Guests<NoInfer<TRole>> | undefined; readonly roles: AccessPolicy<TRole> };

interface Declared<TOptions extends BetterAuthOptions, TCodes> extends Omit<SignInWays, "codes"> {
	readonly codes?: [MisusedCodes<TCodes, TOptions>] extends [never] ? TCodes : MisusedCodes<TCodes, TOptions>;
	readonly options: TOptions & MountManaged;
}

export function defineAuth<const TOptions extends BetterAuthOptions, TRole extends string = never, TCodes extends true | undefined = undefined>(
	declaration: Declared<TOptions, TCodes> & Roles<TRole>,
): NoInfer<[TRole] extends [never] ? DefinedAuth<TOptions, TCodes> : RoleAuthDeclaration<TRole, TOptions, TCodes>>;
export function defineAuth(declaration: AuthDeclaration) {
	return declaration.guests === undefined ? declaration : { ...declaration, options: guestOptions(declaration.options, declaration.guests) };
}
