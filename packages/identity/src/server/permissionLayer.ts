import { Context, Effect, Layer } from "effect";
import type { Permission } from "@shivaedev/access/permission.ts";
import { permissionMiddleware } from "#permissionMiddleware.ts";
import { guarded, withPolicy } from "#server/guarded.ts";
import { requirePermission } from "#server/requirePermission.ts";

export function permissionLayer<const TName extends string, const TStrength extends Permission["strength"]>(permission: {
	readonly name: TName;
	readonly strength: TStrength;
}) {
	return Layer.effect(permissionMiddleware(permission), withPolicy(guarded(() => Effect.as(requirePermission(permission), Context.empty()))));
}
