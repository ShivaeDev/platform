import { Effect, Schema } from "effect";
import { hasPermission, Permission } from "#permission.ts";
import type { Role as RoleDefinition } from "#role.ts";

type RoleList = readonly [RoleDefinition, ...RoleDefinition[]];

type RepeatedName<TRoles extends readonly RoleDefinition[], TSeen extends string = never> = TRoles extends readonly [
	infer THead extends RoleDefinition,
	...infer TTail extends readonly RoleDefinition[],
]
	? (string extends THead["name"] ? never : THead["name"] extends TSeen ? THead["name"] : never) | RepeatedName<TTail, TSeen | THead["name"]>
	: never;

type DistinctNames<TRoles extends RoleList> = [RepeatedName<TRoles>] extends [never]
	? unknown
	: { readonly "each role name is declared once": RepeatedName<TRoles> };

export type AccessPolicy<TName extends string> = ReturnType<typeof accessPolicy<TName>>;

export function roleSet<const TRoles extends RoleList>(...roles: TRoles & DistinctNames<TRoles>): AccessPolicy<TRoles[number]["name"]> {
	return accessPolicy<TRoles[number]["name"]>(roles);
}

function accessPolicy<TName extends string>(roles: readonly RoleDefinition<TName>[]) {
	const Role = Schema.Literals(roles.map((role) => role.name));
	const grantsByName = new Map<string, readonly Permission[]>();
	for (const role of roles) {
		if (!grantsByName.has(role.name)) {
			grantsByName.set(role.name, role.permissions);
		}
	}
	function grants(name: TName): readonly Permission[] {
		return grantsByName.get(name) ?? [];
	}
	function holders(permission: Permission): readonly TName[] {
		return Role.literals.filter((name) => hasPermission(grants(name), permission));
	}
	function resolve(stored: unknown) {
		return Effect.gen(function* () {
			const role = yield* Schema.decodeUnknownEffect(Role)(stored);
			const permissions = yield* Schema.decodeUnknownEffect(Schema.Array(Permission))(grants(role));
			return { permissions, role };
		});
	}
	return {
		grants,
		holders,
		Role,
		resolve,
	};
}

export type RoleSet = Pick<AccessPolicy<string>, "holders" | "resolve">;
