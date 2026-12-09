import { Effect } from "effect";
import type { OwnPermission } from "@shivaedev/access/permission.ts";
import { SessionUser } from "#identity.ts";
import { requirePermission } from "#server/requirePermission.ts";

export function requireAccess(permission: OwnPermission, ownerId: string) {
	return Effect.flatMap(SessionUser, (user) => requirePermission(user.id === ownerId ? permission : permission.any));
}
