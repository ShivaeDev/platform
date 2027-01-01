import type { BetterAuthOptions } from "better-auth";
import type { AccessPolicy, RoleSet } from "@shivaedev/access/roleSet.ts";
import { type Guests, guestOptions } from "#server/better-auth/guestOptions.ts";
import type { SignInProvider } from "#server/better-auth/providerKeys.ts";

// The secret comes from BETTER_AUTH_SECRET, and the trusted origins from the mount's browser origin policy, so neither is declared here. Every client of the platform reaches auth at /api/auth, so no path is either.
// Sessions live in the application's PostgreSQL alone, so a revoked one is refused at its next request. Better Auth keeps its cookie cache off unless an option turns it on. A new password always ends every session, since a thief may hold one. An address changes only through the link that was sent to it, or a link to the old one would speak for the new one.
interface MountManaged {
	readonly basePath?: never;
	readonly database?: never;
	readonly emailAndPassword?: { readonly revokeSessionsOnPasswordReset?: never } | undefined;
	readonly secondaryStorage?: never;
	readonly secret?: never;
	readonly session?: { readonly cookieCache?: never; readonly expiresIn?: never };
	readonly trustedOrigins?: never;
	readonly user?: { readonly changeEmail?: { readonly updateEmailWithoutVerification?: never } };
}

export type AuthDeclaration<TOptions extends BetterAuthOptions = DeclaredOptions> = {
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions & MountManaged;
	readonly providers?: readonly SignInProvider[] | undefined;
} & (
	| { readonly defaultRole?: undefined; readonly guests?: undefined; readonly roles?: undefined }
	| { readonly defaultRole: string; readonly guests?: Guests | undefined; readonly roles: RoleSet }
);

type BetterAuthUser = NonNullable<BetterAuthOptions["user"]>;

export type DeclaredOptions = Omit<BetterAuthOptions, keyof MountManaged> & {
	readonly emailAndPassword?: Omit<NonNullable<BetterAuthOptions["emailAndPassword"]>, "revokeSessionsOnPasswordReset"> | undefined;
	readonly session?: Omit<NonNullable<BetterAuthOptions["session"]>, "cookieCache" | "expiresIn">;
	readonly user?: Omit<BetterAuthUser, "changeEmail"> & {
		readonly changeEmail?: Omit<NonNullable<BetterAuthUser["changeEmail"]>, "updateEmailWithoutVerification">;
	};
};

// defineAuth returns the options exactly as declared, without the refused keys its parameter adds: Better Auth infers `Auth<never>` from options that carry them, so a spread of the declared options would type the mounted instance as never.
export interface DefinedAuth<TOptions extends BetterAuthOptions = DeclaredOptions> {
	readonly defaultRole?: undefined;
	readonly guests?: undefined;
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions;
	readonly providers?: readonly SignInProvider[] | undefined;
	readonly roles?: undefined;
}

export interface RoleAuthDeclaration<TRole extends string, TOptions extends BetterAuthOptions = DeclaredOptions> {
	readonly defaultRole: TRole;
	readonly guests?: Guests<TRole> | undefined;
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions;
	readonly providers?: readonly SignInProvider[] | undefined;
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

export function defineAuth<const TOptions extends BetterAuthOptions, TRole extends string>(declaration: {
	readonly defaultRole: NoInfer<TRole>;
	readonly guests?: Guests<NoInfer<TRole>> | undefined;
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions & MountManaged;
	readonly providers?: readonly SignInProvider[] | undefined;
	readonly roles: AccessPolicy<TRole>;
}): RoleAuthDeclaration<TRole, TOptions>;
export function defineAuth<const TOptions extends BetterAuthOptions>(declaration: {
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions & MountManaged;
	readonly providers?: readonly SignInProvider[] | undefined;
}): DefinedAuth<TOptions>;
export function defineAuth(declaration: AuthDeclaration) {
	return declaration.guests === undefined ? declaration : { ...declaration, options: guestOptions(declaration.options, declaration.guests) };
}
