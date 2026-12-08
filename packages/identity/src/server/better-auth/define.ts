import type { BetterAuthOptions } from "better-auth";
import type { AccessPolicy, RoleSet } from "@shivaedev/access/roleSet.ts";

interface WithoutSecret {
	readonly secret?: undefined;
}

export type AuthDeclaration<TOptions extends BetterAuthOptions = BetterAuthOptions> = {
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions & WithoutSecret;
} & ({ readonly defaultRole?: undefined; readonly roles?: undefined } | { readonly defaultRole: string; readonly roles: RoleSet });

type DeclaredOptions = Omit<BetterAuthOptions, "secret">;

// defineAuth returns the options exactly as declared, without the `secret?: undefined` its parameter adds: Better Auth infers `Auth<never>` from options that carry it, so a spread of the declared options would type the mounted instance as never.
export interface DefinedAuth<TOptions extends BetterAuthOptions = DeclaredOptions> {
	readonly defaultRole?: undefined;
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions;
	readonly roles?: undefined;
}

export interface RoleAuthDeclaration<TRole extends string, TOptions extends BetterAuthOptions = DeclaredOptions> {
	readonly defaultRole: TRole;
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions;
	readonly roles: AccessPolicy<TRole>;
}

export interface AuthSchemaDeclaration {
	readonly defaultRole?: string | undefined;
	readonly options: Omit<BetterAuthOptions, "database">;
}

export function storedRole(auth: AuthSchemaDeclaration) {
	return auth.defaultRole === undefined ? undefined : { defaultRole: auth.defaultRole };
}

export interface RoleTables<TRole extends string> {
	readonly options?: BetterAuthOptions | undefined;
	readonly roles: Pick<AccessPolicy<TRole>, "Role" | "hasPermission">;
}

export function defineAuth<const TOptions extends BetterAuthOptions, TRole extends string>(declaration: {
	readonly defaultRole: NoInfer<TRole>;
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions & WithoutSecret;
	readonly roles: AccessPolicy<TRole>;
}): RoleAuthDeclaration<TRole, TOptions>;
export function defineAuth<const TOptions extends BetterAuthOptions>(declaration: {
	readonly nativeOrigins?: readonly string[] | undefined;
	readonly options: TOptions & WithoutSecret;
}): DefinedAuth<TOptions>;
export function defineAuth(declaration: AuthDeclaration) {
	return declaration;
}
