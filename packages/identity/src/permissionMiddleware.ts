import { Option, Predicate, Schema } from "effect";
import { RpcMiddleware } from "effect/rpc";
import { Permission } from "@shivaedev/access/permission.ts";
import type { Identity, SessionUser } from "#identity.ts";
import { IdentityFailures } from "#middleware.ts";

// The check of one permission. The strength is part of it, so that a check of `own` never stands in for one of `any`.
export interface PermissionCheck<TName extends string = string, TStrength extends Permission["strength"] = Permission["strength"]> {
	readonly PermissionCheck: `${TName}:${TStrength}`;
	// Effect reads from this field what a middleware provides and how it fails.
	readonly [RpcMiddleware.TypeId]: {
		readonly clientError: never;
		readonly error: typeof IdentityFailures;
		readonly provides: Identity | SessionUser;
		readonly requires: never;
	};
}

const isPermission = Schema.is(Permission);

export function permissionMiddleware<const TName extends string, const TStrength extends Permission["strength"]>(permission: {
	readonly name: TName;
	readonly strength: TStrength;
}) {
	return Object.assign(
		RpcMiddleware.Service<PermissionCheck<TName, TStrength>, { provides: Identity | SessionUser }>()(
			`@shivaedev/identity/PermissionCheck/${permission.name}:${permission.strength}`,
			{ error: IdentityFailures },
		),
		{ permission },
	);
}

export function checkedPermission(middleware: unknown): Option.Option<Permission> {
	return Predicate.hasProperty(middleware, "permission") && isPermission(middleware.permission) ? Option.some(middleware.permission) : Option.none();
}
