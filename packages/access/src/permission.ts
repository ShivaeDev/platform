import { Schema } from "effect";

export const Permission = Schema.Struct({ name: Schema.String, strength: Schema.Literals(["own", "any"]) });
export type Permission = typeof Permission.Type;

type OwnName<TName> = TName extends `admin.${string}` ? "a name that starts with admin. is one of Platform's: leave admin. out" : TName;

export function permission<const TName extends `${string}.${string}`>(name: OwnName<TName>) {
	return named(name);
}

// A permission of the admin area. Its name can never be one that an app gives.
export function adminPermission<const TName extends `${string}.${string}`>(name: TName) {
	return named(`admin.${name}` as const);
}

function named<const TName extends string>(name: TName) {
	return { any: { name, strength: "any" }, name, strength: "own" } as const;
}

export function hasPermission(grants: readonly Permission[] | undefined, required: Permission): boolean {
	return grants?.some((grant) => grant.name === required.name && (grant.strength === "any" || grant.strength === required.strength)) ?? false;
}
